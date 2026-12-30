using System.Text.Json;
using System.Text.Json.Serialization;

namespace GameBreak;

internal record Auth(string? Token);
internal record Provider(string? Steamid, int Appid, long? Timestamp);
internal record Map(string? Name, string? Phase, int? Round, string? Mode);
internal record Round(string? Phase);
internal record State(int? Health);
internal record Stats(int? Deaths);
internal record Player(string? Steamid, string? Team, State? State, Stats? MatchStats);
internal record Snapshot(Auth? Auth, Provider? Provider, Map? Map, Round? Round, Player? Player)
{
    public static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        NumberHandling = JsonNumberHandling.AllowReadingFromString
    };
}

internal enum Switch { None, Web, Game, Dismiss }

// Accessed only on the WinForms thread. The observed player may change after death.
internal sealed class GameState
{
    private string? mapName, owner;
    private int? roundNumber, deaths;
    private long? lastTimestamp;
    private bool alive, waiting, sawEnd, sawZero;
    public void ManualBreak()
    {
        if (mapName == null) return;
        waiting = true;
        alive = false;
    }

    public Switch Reset()
    {
        var result = waiting ? Switch.Dismiss : Switch.None;
        mapName = owner = null;
        roundNumber = deaths = null;
        lastTimestamp = null;
        waiting = alive = sawEnd = sawZero = false;
        return result;
    }

    public Switch Update(Snapshot data)
    {
        if (data.Provider is not { Appid: 730, Steamid: { Length: > 0 } id } || id == "0")
            return Switch.None;

        // GSI timestamps are in seconds. Several valid updates can share a second.
        var timestamp = data.Provider.Timestamp;
        if (owner == id && timestamp > 0 && timestamp < lastTimestamp) return Switch.None;
        if (timestamp > 0) lastTimestamp = timestamp;
        var map = data.Map;
        if (map?.Phase == "intermission")
        {
            sawEnd = true;
            return Switch.None;
        }
        if (map?.Phase != "live" || string.IsNullOrEmpty(map.Name) ||
            map.Mode is "deathmatch" or "gungameprogressive")
            return Reset();

        var result = Switch.None;
        if (mapName != map.Name || owner != id)
        {
            result = Reset();
            mapName = map.Name;
            owner = id;
            lastTimestamp = timestamp;
        }

        var me = data.Player?.Steamid == id ? data.Player : null;
        if (string.Equals(me?.Team, "spectator", StringComparison.OrdinalIgnoreCase)) return Reset();
        var phase = data.Round?.Phase;
        if (phase is not ("freezetime" or "live" or "over")) return result;

        bool playing = me?.Team is "CT" or "T";
        int? hp = playing ? me?.State?.Health : null;
        int? count = playing ? me?.MatchStats?.Deaths : null;
        // The score and map.round can advance during "over", before buying starts.
        bool changed = map.Round.HasValue && roundNumber.HasValue && map.Round != roundNumber;
        // A delayed health sample alone must not re-arm the same numbered round.
        bool respawn = waiting && sawZero && hp > 0 && !roundNumber.HasValue;
        if (phase == "freezetime" || phase == "live" && (sawEnd || changed || respawn))
        {
            if (waiting) result = Switch.Game;
            waiting = alive = sawEnd = sawZero = false;
            deaths = null;
        }
        roundNumber = map.Round ?? roundNumber;
        if (phase == "over") sawEnd = true;
        if (!playing) return result;
        if (waiting)
        {
            sawZero |= hp == 0;
            return result;
        }

        if (phase != "freezetime" && alive && (hp == 0 || count > deaths))
        {
            waiting = true;
            sawZero = hp == 0;
            alive = false;
            return Switch.Web;
        }
        if (hp.HasValue) alive = hp > 0;
        deaths = count ?? deaths;
        return result;
    }
}
