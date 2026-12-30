using System.Text.RegularExpressions;

namespace GameBreak;

internal sealed class ScreenState(Game game)
{
    private int hits;
    private bool suppressed;
    private int clearFrames;

    public void Suppress()
    {
        hits = clearFrames = 0;
        suppressed = true;
    }

    public Switch Update(string text, bool waiting)
    {
        var s = Regex.Replace(text.ToUpperInvariant(), @"[^\p{L}\p{N}]", "");
        bool Has(params string[] words) => words.Any(s.Contains);
        bool settings = Has("恢复默认", "按键设置", "图像设置", "恢复预设", "键位设置", "恢复默认值",
            "RESTOREDEFAULTS", "RESETTODEFAULT", "KEYBINDINGS", "GRAPHICSSETTINGS");
        if (settings)
        {
            hits = 0;
            return Switch.None;
        }
        bool done, dead;
        if (game == Game.Valorant)
        {
            done = Has("购买阶段", "购买时间", "购物阶段", "BUYPHASE", "你已被复活", "已将你复活", "YOUHAVEBEENREVIVED",
                "按B购买", "按B键购买", "按B开启商店", "PRESSBTOBUY", "比赛结束", "对局结束",
                "MATCHEND", "最终比分", "再玩一次", "再次排队", "PLAYAGAIN");
            dead = Has("战斗报告", "战斗记录", "对战报告", "战斗统计", "战斗简报", "COMBATREPORT",
                "观战中", "正在观战", "SPECTATING") || Has("上一名玩家", "上一个玩家", "PREVIOUSPLAYER") &&
                Has("下一名玩家", "下一个玩家", "NEXTPLAYER");
        }
        else
        {
            done = Has("队伍排名", "队伍名次", "队伍已被淘汰", "全队淘汰", "大吉大利", "比赛结果",
                "比赛结算", "最终排名", "TEAMRANK", "SQUADWIPED", "WINNERWINNER",
                "MATCHSTARTSIN", "比赛将在", "比赛即将开始", "游戏将在", "距离比赛开始",
                "跳伞", "离开飞机", "打开降落伞", "开伞", "DEPLOYPARACHUTE", "FEJECT",
                "召回成功", "已被召回", "已被复活", "已重新部署", "REDEPLOYING") ||
                Has("生存时间", "SURVIVALTIME") && Has("返回大厅", "退出至大厅", "EXITTOLOBBY");
            bool down = Has("被击倒", "你已倒地", "等待救援", "正在被救援", "正在救援你", "放弃救援",
                "KNOCKEDOUT", "BEINGREVIVED", "GIVEUP") ||
                Regex.IsMatch(s, "(你|您)被.{0,50}击倒");
            dead = !down && (Has("你已被淘汰", "您已被淘汰", "你被淘汰", "您被淘汰", "你已死亡", "您已死亡",
                "YOUWEREELIMINATED", "YOUAREDEAD", "死亡回放", "淘汰回放", "淘汰回看", "DEATHCAM",
                "正在观战", "观战中", "正在观看队友", "SPECTATING") ||
                Regex.IsMatch(s, "(你|您)被.{1,50}(淘汰|击杀)") ||
                Has("观战", "观看比赛", "SPECTATE") && Has("返回大厅", "退出至大厅", "EXITTOLOBBY"));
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
