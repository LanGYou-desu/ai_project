using System.Runtime.InteropServices;
using Windows.Globalization;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using Windows.Graphics.DirectX.Direct3D11;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using WinRT;

namespace GameBreak;

internal readonly record struct OcrLineBox(string Text, float X, float Y, float Width, float Height)
{
    public float CenterX => X + Width * 0.5f;
    public float CenterY => Y + Height * 0.5f;
}

internal sealed record OcrFrame(IReadOnlyList<OcrLineBox> Lines)
{
    public bool IsEmpty => Lines.Count == 0 || Lines.All(l => string.IsNullOrWhiteSpace(l.Text));
    public string FullText => string.Join("\n", Lines.Select(l => l.Text));
}

// The capture target is a single game HWND, including when another window covers it.
internal sealed class WindowReader : IDisposable
{
    [ComImport, Guid("3628e81b-3cac-4c60-b7f4-23ce0e0c3356"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ICaptureInterop
    {
        nint CreateForWindow(nint window, ref Guid iid);
    }

    [ComImport, Guid("5B0D3235-4DBA-4D44-865E-8F1D0E4FD04D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private unsafe interface IMemoryBufferByteAccess
    {
        void GetBuffer(out byte* buffer, out uint capacity);
    }

    [DllImport("combase.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int WindowsCreateString(string name, int length, out nint value);
    [DllImport("combase.dll")] private static extern int WindowsDeleteString(nint value);
    [DllImport("combase.dll")] private static extern int RoGetActivationFactory(nint name, ref Guid iid,
        [MarshalAs(UnmanagedType.Interface)] out ICaptureInterop factory);
    [DllImport("d3d11.dll")] private static extern int D3D11CreateDevice(nint adapter, int type, nint module,
        uint flags, nint levels, int count, int sdk, out nint device, out int level, nint context);
    [DllImport("d3d11.dll")] private static extern int CreateDirect3D11DeviceFromDXGIDevice(nint dxgi, out nint device);

    private static GraphicsCaptureItem Item(nint hwnd)
    {
        const string name = "Windows.Graphics.Capture.GraphicsCaptureItem";
        Marshal.ThrowExceptionForHR(WindowsCreateString(name, name.Length, out nint value));
        try
        {
            var iid = typeof(ICaptureInterop).GUID;
            Marshal.ThrowExceptionForHR(RoGetActivationFactory(value, ref iid, out var factory));
            var itemId = new Guid("79c3f95b-31f7-4ec2-a464-632ef5d30760");
            var ptr = factory.CreateForWindow(hwnd, ref itemId);
            try { return GraphicsCaptureItem.FromAbi(ptr); }
            finally { Marshal.Release(ptr); }
        }
        finally { WindowsDeleteString(value); }
    }

    private static IDirect3DDevice Device()
    {
        Marshal.ThrowExceptionForHR(D3D11CreateDevice(0, 1, 0, 0x20, 0, 0, 7, out var d3d, out _, 0));
        nint dxgi = 0, ptr = 0;
        try
        {
            var id = new Guid("54ec77fa-1377-44e6-8c32-88fd5f44c84c");
            Marshal.ThrowExceptionForHR(Marshal.QueryInterface(d3d, ref id, out dxgi));
            Marshal.ThrowExceptionForHR(CreateDirect3D11DeviceFromDXGIDevice(dxgi, out ptr));
            return MarshalInterface<IDirect3DDevice>.FromAbi(ptr);
        }
        finally
        {
            if (ptr != 0) Marshal.Release(ptr);
            if (dxgi != 0) Marshal.Release(dxgi);
            Marshal.Release(d3d);
        }
    }

    private static OcrEngine CreateOcrEngine()
    {
        var preferred = OcrEngine.TryCreateFromLanguage(new Language("zh-Hans-CN"));
        if (preferred != null) return preferred;
        foreach (var lang in OcrEngine.AvailableRecognizerLanguages)
        {
            if (lang.LanguageTag.StartsWith("zh-Hans", StringComparison.OrdinalIgnoreCase))
            {
                var zh = OcrEngine.TryCreateFromLanguage(lang);
                if (zh != null) return zh;
            }
        }
        return OcrEngine.TryCreateFromLanguage(new Language("en-US"))
            ?? OcrEngine.TryCreateFromUserProfileLanguages()
            ?? OcrEngine.AvailableRecognizerLanguages.Select(OcrEngine.TryCreateFromLanguage).FirstOrDefault(e => e != null)
            ?? throw new NotSupportedException("请安装 Windows 文字识别语言包。");
    }

    private readonly OcrEngine engine;
    private readonly IDirect3DDevice device;
    private readonly GraphicsCaptureItem item;
    private readonly Direct3D11CaptureFramePool pool;
    private readonly GraphicsCaptureSession session;
    private global::Windows.Graphics.SizeInt32 size;
    private volatile bool closed;
    private volatile bool disposed;
    private const DirectXPixelFormat Format = DirectXPixelFormat.B8G8R8A8UIntNormalized;

    public bool IsClosed => closed || disposed;

    public WindowReader(nint window)
    {
        if (!GraphicsCaptureSession.IsSupported()) throw new NotSupportedException("此系统无法捕获游戏窗口。");
        engine = CreateOcrEngine();
        item = Item(window);
        size = item.Size;
        if (size.Width < 100 || size.Height < 100)
            throw new InvalidOperationException("目标窗口尺寸过小或已最小化，暂无法捕获。");
        device = Device();
        try
        {
            pool = Direct3D11CaptureFramePool.CreateFreeThreaded(device, Format, 2, size);
            session = pool.CreateCaptureSession(item);
            session.IsCursorCaptureEnabled = false;
            item.Closed += OnClosed;
            session.StartCapture();
        }
        catch
        {
            item.Closed -= OnClosed;
            session?.Dispose();
            pool?.Dispose();
            device.Dispose();
            throw;
        }
    }

    private void OnClosed(GraphicsCaptureItem sender, object args) => closed = true;

    public async Task<string?> Read() => (await ReadFrame())?.FullText;

    public async Task<OcrFrame?> ReadFrame()
    {
        if (disposed || closed) return null;
        Direct3D11CaptureFrame? frame = null;
        try
        {
            frame = pool.TryGetNextFrame();
            if (frame == null) return null;
            // Drain queued frames to always process the newest image.
            while (pool.TryGetNextFrame() is { } latest)
            {
                frame.Dispose();
                frame = latest;
            }
        }
        catch (ObjectDisposedException)
        {
            frame?.Dispose();
            return null;
        }

        SoftwareBitmap? image = null;
        using (frame)
        {
            var current = frame.ContentSize;
            if (current.Width < 100 || current.Height < 100) return null;
            if (size.Width == current.Width && size.Height == current.Height)
                image = await SoftwareBitmap.CreateCopyFromSurfaceAsync(frame.Surface);
            else size = current;
        }
        if (disposed)
        {
            image?.Dispose();
            return null;
        }
        if (image == null)
        {
            try { pool.Recreate(device, Format, 2, size); }
            catch (ObjectDisposedException) { }
            return null;
        }

        using (image)
        {
            var maxDim = Math.Min(OcrEngine.MaxImageDimension, 1920u);
            var ocrInput = DownscaleIfNeeded(image, maxDim, Math.Min(OcrEngine.MaxImageDimension, 1200u));
            try
            {
                float invW = 1f / Math.Max(1, ocrInput.PixelWidth);
                float invH = 1f / Math.Max(1, ocrInput.PixelHeight);
                var result = await engine.RecognizeAsync(ocrInput);
                var lines = new List<OcrLineBox>(result.Lines.Count);
                foreach (var line in result.Lines)
                {
                    if (string.IsNullOrWhiteSpace(line.Text)) continue;
                    double minX = double.MaxValue, minY = double.MaxValue, maxX = 0, maxY = 0;
                    foreach (var word in line.Words)
                    {
                        var r = word.BoundingRect;
                        if (r.X < minX) minX = r.X;
                        if (r.Y < minY) minY = r.Y;
                        if (r.X + r.Width > maxX) maxX = r.X + r.Width;
                        if (r.Y + r.Height > maxY) maxY = r.Y + r.Height;
                    }
                    if (minX <= maxX && minY <= maxY)
                    {
                        lines.Add(new OcrLineBox(
                            line.Text,
                            (float)(minX * invW),
                            (float)(minY * invH),
                            (float)((maxX - minX) * invW),
                            (float)((maxY - minY) * invH)));
                    }
                    else
                    {
                        lines.Add(new OcrLineBox(line.Text, 0.5f, 0.5f, 0f, 0f));
                    }
                }
                return new OcrFrame(lines);
            }
            finally
            {
                if (!ReferenceEquals(ocrInput, image)) ocrInput.Dispose();
            }
        }
    }

    // Fast in-memory BGRA8 downscale for 2K/4K/ultrawide monitors to keep OCR fast and within MaxImageDimension.
    internal static unsafe SoftwareBitmap DownscaleIfNeeded(SoftwareBitmap source, uint maxWidth = 1920, uint maxHeight = 1200)
    {
        int srcW = source.PixelWidth;
        int srcH = source.PixelHeight;
        if (srcW <= maxWidth && srcH <= maxHeight) return source;
        if (source.BitmapPixelFormat != BitmapPixelFormat.Bgra8) return source;

        double scale = Math.Min((double)maxWidth / srcW, (double)maxHeight / srcH);
        int dstW = Math.Max(1, (int)(srcW * scale));
        int dstH = Math.Max(1, (int)(srcH * scale));
        var dest = new SoftwareBitmap(BitmapPixelFormat.Bgra8, dstW, dstH, source.BitmapAlphaMode);

        using var srcBuf = source.LockBuffer(BitmapBufferAccessMode.Read);
        using var dstBuf = dest.LockBuffer(BitmapBufferAccessMode.Write);
        using var srcRef = srcBuf.CreateReference();
        using var dstRef = dstBuf.CreateReference();

        var srcPlane = srcBuf.GetPlaneDescription(0);
        var dstPlane = dstBuf.GetPlaneDescription(0);
        srcRef.As<IMemoryBufferByteAccess>().GetBuffer(out byte* srcPtr, out _);
        dstRef.As<IMemoryBufferByteAccess>().GetBuffer(out byte* dstPtr, out _);

        int xStep = (srcW << 16) / dstW;
        int yStep = (srcH << 16) / dstH;
        for (int y = 0; y < dstH; y++)
        {
            int sy = Math.Min(srcH - 1, (y * yStep) >> 16);
            int sy2 = Math.Min(srcH - 1, sy + 1);
            byte* row1 = srcPtr + srcPlane.StartIndex + sy * srcPlane.Stride;
            byte* row2 = srcPtr + srcPlane.StartIndex + sy2 * srcPlane.Stride;
            byte* outRow = dstPtr + dstPlane.StartIndex + y * dstPlane.Stride;

            int sxFixed = 0;
            for (int x = 0; x < dstW; x++)
            {
                int sx = Math.Min(srcW - 1, sxFixed >> 16);
                int sx2 = Math.Min(srcW - 1, sx + 1);
                int o1 = sx * 4;
                int o2 = sx2 * 4;
                int d = x * 4;
                outRow[d] = (byte)((row1[o1] + row1[o2] + row2[o1] + row2[o2] + 2) >> 2);
                outRow[d + 1] = (byte)((row1[o1 + 1] + row1[o2 + 1] + row2[o1 + 1] + row2[o2 + 1] + 2) >> 2);
                outRow[d + 2] = (byte)((row1[o1 + 2] + row1[o2 + 2] + row2[o1 + 2] + row2[o2 + 2] + 2) >> 2);
                outRow[d + 3] = 255;
                sxFixed += xStep;
            }
        }
        return dest;
    }

    public void Dispose()
    {
        if (disposed) return;
        disposed = true;
        item.Closed -= OnClosed;
        session.Dispose();
        pool.Dispose();
        device.Dispose();
    }
}
