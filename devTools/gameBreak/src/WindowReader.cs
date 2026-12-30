using System.Runtime.InteropServices;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using Windows.Graphics.DirectX.Direct3D11;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using Windows.Globalization;

namespace GameBreak;

// The capture target is a single game HWND, including when Edge covers it.
internal sealed class WindowReader : IDisposable
{
    [ComImport, Guid("3628e81b-3cac-4c60-b7f4-23ce0e0c3356"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ICaptureInterop
    {
        nint CreateForWindow(nint window, ref Guid iid);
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
            return WinRT.MarshalInterface<IDirect3DDevice>.FromAbi(ptr);
        }
        finally
        {
            if (ptr != 0) Marshal.Release(ptr);
            if (dxgi != 0) Marshal.Release(dxgi);
            Marshal.Release(d3d);
        }
    }

    private readonly OcrEngine engine;
    private readonly IDirect3DDevice device;
    private readonly Direct3D11CaptureFramePool pool;
    private readonly GraphicsCaptureSession session;
    private global::Windows.Graphics.SizeInt32 size;
    private const DirectXPixelFormat Format = DirectXPixelFormat.B8G8R8A8UIntNormalized;

    public WindowReader(nint window)
    {
        if (!GraphicsCaptureSession.IsSupported()) throw new NotSupportedException("此系统无法捕获游戏窗口。");
        engine = OcrEngine.TryCreateFromLanguage(new Language("zh-Hans-CN")) ??
            OcrEngine.TryCreateFromLanguage(new Language("en-US")) ?? throw new NotSupportedException("请安装 Windows 文字识别语言包。");
        var item = Item(window);
        size = item.Size;
        device = Device();
        try
        {
            pool = Direct3D11CaptureFramePool.CreateFreeThreaded(device, Format, 2, size);
            session = pool.CreateCaptureSession(item);
            session.IsCursorCaptureEnabled = false;
            session.StartCapture();
        }
        catch { session?.Dispose(); pool?.Dispose(); device.Dispose(); throw; }
    }

    public async Task<string?> Read()
    {
        var frame = pool.TryGetNextFrame();
        if (frame == null) return null;
        // Process the newest available image, then release the GPU buffer before OCR.
        var latest = pool.TryGetNextFrame();
        if (latest != null) { frame.Dispose(); frame = latest; }
        SoftwareBitmap? image = null;
        using (frame)
        {
            var current = frame.ContentSize;
            if (current.Width < 100 || current.Height < 100) return null;
            if (size.Width == current.Width && size.Height == current.Height)
                image = await SoftwareBitmap.CreateCopyFromSurfaceAsync(frame.Surface);
            else size = current;
        }
        if (image == null)
        {
            pool.Recreate(device, Format, 2, size);
            return null;
        }
        using (image)
        {
            var result = await engine.RecognizeAsync(image);
            return string.Join("\n", result.Lines.Select(line => line.Text));
        }
    }

    public void Dispose()
    {
        session.Dispose();
        pool.Dispose();
        device.Dispose();
    }
}
