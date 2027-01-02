using System.Text;
using System.Text.RegularExpressions;

namespace GameBreak;

internal sealed partial class ScreenState(Game game)
{
    private static readonly string[] SettingsWords =
    [
        "恢复默认", "按键设置", "图像设置", "恢复预设", "键位设置", "恢复默认值",
        "RESTOREDEFAULTS", "RESETTODEFAULT", "KEYBINDINGS", "GRAPHICSSETTINGS"
    ];

    // --- VALORANT (CN & EN real HUD strings) ---
    // Suppress switching during instant-respawn modes or Clove's self-revive window.
    private static readonly string[] ValHoldWords =
    [
        "唯我独尊", "NOTDEADYET", "按X复活", "PRESSXTOREVIVE",
        "重生倒计时", "即将重生", "RESPAWNING", "RESPAWNIN",
        "死斗模式", "团队乱斗", "DEATHMATCH"
    ];

    private static readonly string[] ValDoneWords =
    [
        // Buy phase / barriers
        "购买阶段", "选购阶段", "购买时间", "购物阶段", "BUYPHASE",
        "按B打开商店", "按B键打开商店", "按B购买", "按B键购买", "按B开启商店", "打开商店",
        "PRESSBTOBUY", "OPENSHOP", "购买屏障", "屏障即将降下", "屏障降下", "BARRIERSDROP",
        // Halftime / overtime
        "攻防互换", "SWITCHINGSIDES", "SWITCHSIDES", "HALFTIME", "加时赛", "OVERTIME",
        // Revive (Sage / Clove)
        "正在复活", "已复活", "你已被复活", "已将你复活",
        "YOUHAVEBEENREVIVED", "BEINGREVIVED", "RESURRECTING", "RESURRECTED",
        // Match end
        "比赛结束", "对局结束", "对局结算", "MATCHEND", "MATCHSUMMARY",
        "最终比分", "再玩一次", "再次排队", "PLAYAGAIN"
    ];

    private static readonly string[] ValDeadWords =
    [
        "战斗报告", "战斗记录", "对战报告", "战斗统计", "战斗简报", "COMBATREPORT",
        "观战中", "正在观战", "SPECTATING"
    ];

    // Fallback pair inside the Combat Report panel when its header is clipped/missed.
    private static readonly string[] ValDamageDealt = ["造成伤害", "DAMAGEDEALT"];
    private static readonly string[] ValDamageTaken = ["受到伤害", "DAMAGERECEIVED", "DAMAGETAKEN"];
    private static readonly string[] ValPrevPlayer = ["上一名玩家", "上一个玩家", "上一个队友", "PREVIOUSPLAYER", "PREVIOUSTEAMMATE"];
    private static readonly string[] ValNextPlayer = ["下一名玩家", "下一个玩家", "下一个队友", "NEXTPLAYER", "NEXTTEAMMATE"];

    // --- PUBG: BATTLEGROUNDS (CN & EN real HUD strings) ---
    // Full-match settlement, lobby return, new match countdown, or actual plane/parachute respawn.
    // Note: "蓝色晶片已成功登记" only means waiting for a later recall plane, NOT respawned yet.
    private static readonly string[] PubgDoneWords =
    [
        // Squad wipe / solo elimination / chicken dinner / match summary
        "队伍排名", "队伍名次", "队伍已被淘汰", "全队淘汰",
        "大吉大利", "今晚吃鸡", "下次好运", "再接再厉",
        "比赛结果", "比赛结算", "比赛总结", "最终排名",
        "TEAMRANK", "SQUADWIPED", "WINNERWINNER", "CHICKENDINNER",
        "BETTERLUCKNEXTTIME", "MATCHSUMMARY",
        // New match countdown
        "MATCHSTARTSIN", "MATCHSTARTINGIN", "比赛将在", "比赛即将开始", "游戏将在", "距离比赛开始",
        // Actual redeploy / airplane / parachute / comeback arena
        "跳伞", "离开飞机", "按F键离开", "按F离开", "打开降落伞", "开伞",
        "DEPLOYPARACHUTE", "PRESSFTOEJECT", "FEJECT",
        "召回成功", "已被召回", "已被复活", "已重新部署", "返回战场", "重返战场",
        "REDEPLOYING", "RETURNTOBATTLEGROUND", "COMEBACKARENA", "COMEBACKBR"
    ];

    private static readonly string[] PubgSummaryMarkers =
    [
        "生存时间", "SURVIVALTIME", "比赛日志", "MATCHLOG", "死亡回放", "DEATHCAM", "伤害量", "淘汰数"
    ];

    private static readonly string[] PubgExitLobbyWords =
    [
        "离开比赛", "返回大厅", "退出至大厅", "EXITTOLOBBY", "RETURNTOLOBBY"
    ];

    // DBNO (Knocked down) & self-AED: player is still active and must NOT switch away.
    private static readonly string[] PubgDownWords =
    [
        "被击倒", "击倒了您", "你已倒地", "等待救援", "正在被救援", "正在救援你", "正在救援", "放弃救援",
        "自救型除颤器", "自救除颤器", "使用自救", "SELFAED",
        "KNOCKEDOUT", "KNOCKEDDOWN", "YOUWEREKNOCKED", "BEINGREVIVED", "GIVEUP", "BLEEDINGOUT"
    ];

    // Confirmed personal elimination / spectating living teammates.
    // Note: standalone "死亡回放"/"DEATHCAM" is intentionally NOT here because it also appears on full-match end screens.
    private static readonly string[] PubgDeadWords =
    [
        "你已被淘汰", "您已被淘汰", "你被淘汰", "您被淘汰",
        "您已阵亡", "你已阵亡", "你已死亡", "您已死亡",
        "YOUWEREELIMINATED", "YOUHAVEBEENELIMINATED", "YOUWEREKILLED", "YOUAREDEAD", "YOUDIED",
        "正在观战", "观战中", "观战队友", "正在观看队友", "观察队友",
        "SPECTATING", "WATCHINGTEAMMATE"
    ];

    private static readonly string[] PubgPrevTeammate = ["上一个队友", "上一名队友", "切换观战", "PREVIOUSTEAMMATE"];
    private static readonly string[] PubgNextTeammate = ["下一个队友", "下一名队友", "NEXTTEAMMATE"];

    [GeneratedRegex(@"[^\p{L}\p{N}]")]
    private static partial Regex StripNonAlphaNum();

    [GeneratedRegex("(你|您)被.{0,50}击倒")]
    private static partial Regex PubgKnockRegex();

    [GeneratedRegex("(你|您)被.{1,50}(淘汰|击杀)")]
    private static partial Regex PubgEliminatedRegex();

    private static bool ContainsAny(string text, string[] words)
    {
        for (int i = 0; i < words.Length; i++)
            if (text.Contains(words[i], StringComparison.Ordinal)) return true;
        return false;
    }

    private bool IsNoiseRegion(OcrLineBox line)
    {
        float cx = line.CenterX;
        float cy = line.CenterY;
        if (game == Game.Valorant)
        {
            // Top-right kill feed (above Combat Report) & bottom-left text chat box.
            if (cx > 0.72f && cy < 0.22f) return true;
            if (cx < 0.30f && cy > 0.58f && cy < 0.86f) return true;
            return false;
        }
        // PUBG top-right kill feed (player names / other players getting knocked or eliminated).
        return cx > 0.68f && cy < 0.26f;
    }

    private int hits;
    private bool suppressed;
    private int clearFrames;

    public void Suppress()
    {
        hits = clearFrames = 0;
        suppressed = true;
    }

    public Switch Update(OcrFrame frame, bool waiting)
    {
        var sb = new StringBuilder();
        foreach (var line in frame.Lines)
        {
            if (IsNoiseRegion(line)) continue;
            if (sb.Length > 0) sb.Append('\n');
            sb.Append(line.Text);
        }
        return Update(sb.ToString(), waiting);
    }

    public Switch Update(string text, bool waiting)
    {
        var s = StripNonAlphaNum().Replace(text.ToUpperInvariant(), "");
        if (ContainsAny(s, SettingsWords))
        {
            hits = 0;
            return Switch.None;
        }

        bool done, dead;
        if (game == Game.Valorant)
        {
            done = ContainsAny(s, ValDoneWords);
            bool hold = ContainsAny(s, ValHoldWords);
            dead = !hold && (
                ContainsAny(s, ValDeadWords) ||
                ContainsAny(s, ValDamageDealt) && ContainsAny(s, ValDamageTaken) ||
                ContainsAny(s, ValPrevPlayer) && ContainsAny(s, ValNextPlayer));
        }
        else
        {
            done = ContainsAny(s, PubgDoneWords) ||
                ContainsAny(s, PubgSummaryMarkers) && ContainsAny(s, PubgExitLobbyWords);
            bool down = ContainsAny(s, PubgDownWords) || PubgKnockRegex().IsMatch(s);
            dead = !down && (
                ContainsAny(s, PubgDeadWords) ||
                PubgEliminatedRegex().IsMatch(s) ||
                ContainsAny(s, PubgPrevTeammate) && ContainsAny(s, PubgNextTeammate));
        }

        // A results screen may also contain the death banner. Return takes precedence.
        if (done)
        {
            Suppress();
            return waiting ? Switch.Game : Switch.None;
        }
        if (waiting) return Switch.None;
        if (!dead)
        {
            hits = 0;
            if (s.Length > 2 && ++clearFrames >= 2) suppressed = false;
            return Switch.None;
        }
        clearFrames = 0;
        if (suppressed || ++hits < 2) return Switch.None;
        Suppress();
        return Switch.Web;
    }
}
