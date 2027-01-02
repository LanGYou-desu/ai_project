using System.Buffers;
using System.Net;
using System.Net.Sockets;
using System.Text;

namespace GameBreak;

internal readonly record struct LocalRequest(string Method, string Path, byte[] Body);

internal readonly record struct LocalResponse(
    int StatusCode,
    string ContentType = "text/plain; charset=utf-8",
    string? Body = null,
    bool NoStore = false);

// Lightweight loopback-only HTTP/1.1 server replacing Kestrel/ASP.NET Core.
internal sealed class LocalServer : IDisposable
{
    public const int MaxBodySize = 128 * 1024;
    private const int MaxHeaderSize = 16 * 1024;

    private readonly TcpListener listener;
    private readonly Func<LocalRequest, CancellationToken, Task<LocalResponse>> handler;
    private readonly CancellationTokenSource stop = new();
    private bool disposed;

    public int Port { get; }

    public LocalServer(int port, Func<LocalRequest, CancellationToken, Task<LocalResponse>> handler)
    {
        this.handler = handler;
        listener = new TcpListener(IPAddress.Loopback, port);
        listener.Start();
        Port = ((IPEndPoint)listener.LocalEndpoint).Port;
        _ = AcceptLoop();
    }

    private async Task AcceptLoop()
    {
        while (!stop.IsCancellationRequested)
        {
            TcpClient client;
            try { client = await listener.AcceptTcpClientAsync(stop.Token); }
            catch (OperationCanceledException) { break; }
            catch (ObjectDisposedException) { break; }
            catch (SocketException) { if (stop.IsCancellationRequested) break; continue; }
            _ = HandleClient(client);
        }
    }

    private async Task HandleClient(TcpClient client)
    {
        using (client)
        {
            client.NoDelay = true;
            using var stream = client.GetStream();
            var reader = new BufferedReader(stream);
            while (!stop.IsCancellationRequested)
            {
                string? headerBlock;
                using (var idle = CancellationTokenSource.CreateLinkedTokenSource(stop.Token))
                {
                    idle.CancelAfter(TimeSpan.FromSeconds(15));
                    try { headerBlock = await reader.ReadHeadersAsync(MaxHeaderSize, idle.Token); }
                    catch { break; }
                }
                if (headerBlock == null) break;
                if (headerBlock.Length == 0)
                {
                    await WriteResponseAsync(stream, new LocalResponse(431), close: true);
                    break;
                }

                var lines = headerBlock.Split("\r\n");
                var requestLine = lines[0].Split(' ', StringSplitOptions.RemoveEmptyEntries);
                if (requestLine.Length < 3)
                {
                    await WriteResponseAsync(stream, new LocalResponse(400), close: true);
                    break;
                }

                var method = requestLine[0];
                var rawTarget = requestLine[1];
                var version = requestLine[2];
                var qIdx = rawTarget.IndexOf('?');
                var path = qIdx >= 0 ? rawTarget[..qIdx] : rawTarget;

                long? contentLength = null;
                bool chunked = false;
                bool expectContinue = false;
                bool closeAfter = version.Equals("HTTP/1.0", StringComparison.OrdinalIgnoreCase);

                bool badHeader = false;
                for (int i = 1; i < lines.Length; i++)
                {
                    var colon = lines[i].IndexOf(':');
                    if (colon <= 0) { badHeader = true; break; }
                    var name = lines[i][..colon].Trim();
                    var val = lines[i][(colon + 1)..].Trim();
                    if (name.Equals("Content-Length", StringComparison.OrdinalIgnoreCase))
                    {
                        if (!long.TryParse(val, out var len) || len < 0) { badHeader = true; break; }
                        contentLength = len;
                    }
                    else if (name.Equals("Transfer-Encoding", StringComparison.OrdinalIgnoreCase))
                    {
                        if (val.Contains("chunked", StringComparison.OrdinalIgnoreCase)) chunked = true;
                    }
                    else if (name.Equals("Expect", StringComparison.OrdinalIgnoreCase))
                    {
                        if (val.Contains("100-continue", StringComparison.OrdinalIgnoreCase)) expectContinue = true;
                    }
                    else if (name.Equals("Connection", StringComparison.OrdinalIgnoreCase))
                    {
                        if (val.Contains("close", StringComparison.OrdinalIgnoreCase)) closeAfter = true;
                        else if (val.Contains("keep-alive", StringComparison.OrdinalIgnoreCase)) closeAfter = false;
                    }
                }

                if (badHeader)
                {
                    await WriteResponseAsync(stream, new LocalResponse(400), close: true);
                    break;
                }

                if (contentLength > MaxBodySize)
                {
                    await WriteResponseAsync(stream, new LocalResponse(413), close: true);
                    break;
                }

                if (expectContinue && (chunked || contentLength > 0))
                {
                    try { await stream.WriteAsync("HTTP/1.1 100 Continue\r\n\r\n"u8.ToArray(), stop.Token); }
                    catch { break; }
                }

                byte[] body;
                using (var bodyCts = CancellationTokenSource.CreateLinkedTokenSource(stop.Token))
                {
                    bodyCts.CancelAfter(TimeSpan.FromSeconds(5));
                    try
                    {
                        if (chunked)
                        {
                            var read = await reader.ReadChunkedAsync(MaxBodySize, bodyCts.Token);
                            if (read == null)
                            {
                                await WriteResponseAsync(stream, new LocalResponse(413), close: true);
                                break;
                            }
                            body = read;
                        }
                        else if (contentLength is > 0)
                        {
                            body = await reader.ReadExactAsync((int)contentLength.Value, bodyCts.Token);
                        }
                        else
                        {
                            body = [];
                        }
                    }
                    catch (FormatException)
                    {
                        await WriteResponseAsync(stream, new LocalResponse(400), close: true);
                        break;
                    }
                    catch { break; }
                }

                LocalResponse response;
                try
                {
                    response = await handler(new LocalRequest(method, path, body), stop.Token);
                }
                catch (OperationCanceledException)
                {
                    break;
                }
                catch
                {
                    response = new LocalResponse(500);
                    closeAfter = true;
                }

                try { await WriteResponseAsync(stream, response, closeAfter); }
                catch { break; }

                if (closeAfter) break;
            }
        }
    }

    private async Task WriteResponseAsync(NetworkStream stream, LocalResponse response, bool close)
    {
        var payload = string.IsNullOrEmpty(response.Body) ? [] : Encoding.UTF8.GetBytes(response.Body);
        var reason = response.StatusCode switch
        {
            200 => "OK",
            400 => "Bad Request",
            403 => "Forbidden",
            404 => "Not Found",
            413 => "Payload Too Large",
            431 => "Request Header Fields Too Large",
            _ => "Internal Server Error"
        };
        var sb = new StringBuilder(192);
        sb.Append("HTTP/1.1 ").Append(response.StatusCode).Append(' ').Append(reason).Append("\r\n");
        if (payload.Length > 0)
            sb.Append("Content-Type: ").Append(response.ContentType).Append("\r\n");
        sb.Append("Content-Length: ").Append(payload.Length).Append("\r\n");
        if (response.NoStore)
        {
            sb.Append("Cache-Control: no-store\r\n");
            sb.Append("Referrer-Policy: no-referrer\r\n");
        }
        sb.Append(close ? "Connection: close\r\n\r\n" : "Connection: keep-alive\r\n\r\n");

        var headerBytes = Encoding.ASCII.GetBytes(sb.ToString());
        await stream.WriteAsync(headerBytes, stop.Token);
        if (payload.Length > 0)
            await stream.WriteAsync(payload, stop.Token);
        await stream.FlushAsync(stop.Token);
    }

    public void Dispose()
    {
        if (disposed) return;
        disposed = true;
        stop.Cancel();
        try { listener.Stop(); } catch { }
        stop.Dispose();
    }

    private sealed class BufferedReader(NetworkStream stream)
    {
        private readonly byte[] buf = new byte[4096];
        private int pos, len;

        private async ValueTask<bool> FillAsync(CancellationToken ct)
        {
            if (pos < len) return true;
            pos = 0;
            len = await stream.ReadAsync(buf, ct);
            return len > 0;
        }

        public async Task<string?> ReadHeadersAsync(int maxBytes, CancellationToken ct)
        {
            using var ms = new MemoryStream(512);
            int state = 0;
            while (true)
            {
                if (!await FillAsync(ct)) return ms.Length == 0 ? null : throw new EndOfStreamException();
                while (pos < len)
                {
                    byte b = buf[pos++];
                    ms.WriteByte(b);
                    if (ms.Length > maxBytes) return "";
                    state = (state, b) switch
                    {
                        (0, (byte)'\r') => 1,
                        (1, (byte)'\n') => 2,
                        (2, (byte)'\r') => 3,
                        (3, (byte)'\n') => 4,
                        (_, (byte)'\r') => 1,
                        _ => 0
                    };
                    if (state == 4)
                    {
                        var count = (int)ms.Length - 4;
                        return Encoding.ASCII.GetString(ms.GetBuffer(), 0, count);
                    }
                }
            }
        }

        public async Task<byte[]> ReadExactAsync(int count, CancellationToken ct)
        {
            var result = new byte[count];
            int offset = 0;
            while (offset < count)
            {
                if (!await FillAsync(ct)) throw new EndOfStreamException();
                int take = Math.Min(count - offset, len - pos);
                Buffer.BlockCopy(buf, pos, result, offset, take);
                pos += take;
                offset += take;
            }
            return result;
        }

        private async Task<string> ReadLineAsync(int maxLength, CancellationToken ct)
        {
            using var ms = new MemoryStream(64);
            bool sawCr = false;
            while (true)
            {
                if (!await FillAsync(ct)) throw new EndOfStreamException();
                while (pos < len)
                {
                    byte b = buf[pos++];
                    if (sawCr && b == (byte)'\n')
                        return Encoding.ASCII.GetString(ms.GetBuffer(), 0, (int)ms.Length - 1);
                    sawCr = b == (byte)'\r';
                    ms.WriteByte(b);
                    if (ms.Length > maxLength) throw new FormatException();
                }
            }
        }

        public async Task<byte[]?> ReadChunkedAsync(int maxBytes, CancellationToken ct)
        {
            using var ms = new MemoryStream();
            while (true)
            {
                var sizeLine = await ReadLineAsync(128, ct);
                var semi = sizeLine.IndexOf(';');
                if (semi >= 0) sizeLine = sizeLine[..semi];
                if (!int.TryParse(sizeLine.Trim(), System.Globalization.NumberStyles.HexNumber, null, out int size) || size < 0)
                    throw new FormatException();
                if (size == 0)
                {
                    // Drain optional trailing headers until empty line.
                    while ((await ReadLineAsync(1024, ct)).Length > 0) { }
                    return ms.ToArray();
                }
                if (ms.Length + size > maxBytes) return null;
                var chunk = await ReadExactAsync(size, ct);
                ms.Write(chunk, 0, chunk.Length);
                var crlf = await ReadExactAsync(2, ct);
                if (crlf[0] != (byte)'\r' || crlf[1] != (byte)'\n') throw new FormatException();
            }
        }
    }
}
