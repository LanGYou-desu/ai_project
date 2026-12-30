using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;

static class Art
{
    static Color C(int rgb) { return Color.FromArgb(unchecked((int)0xff000000) | rgb); }
    static Graphics g;
    const int Ink=0x193652, Dark=0x213f60, White=0xf5fbff, Mint=0x37e8d3, Gold=0xffbe32;
    static PointF[] P(float[] xy)
    {
        var pts=new PointF[xy.Length/2];
        for(int i=0;i<pts.Length;i++) pts[i]=new PointF(xy[2*i],xy[2*i+1]);
        return pts;
    }
    static void Poly(int c, float edge, params float[] xy)
    {
        using(var brush=new SolidBrush(C(c))) g.FillPolygon(brush,P(xy));
        if(edge>0) using(var p=new Pen(C(Ink),edge)) { p.LineJoin=LineJoin.Round; g.DrawPolygon(p,P(xy)); }
    }
    static void Line(int c,float w, params float[] xy)
    {
        using(var p=new Pen(C(c),w)) { p.StartCap=p.EndCap=LineCap.Round; p.LineJoin=LineJoin.Round; g.DrawLines(p,P(xy)); }
    }
    static void Dot(int c,float x,float y,float r)
    {
        using(var brush=new SolidBrush(C(c))) g.FillEllipse(brush,x-r,y-r,2*r,2*r);
    }
    static void Box(int c,float x,float y,float w,float h,float r)
    {
        using(var b=new SolidBrush(C(c)))
        using(var p=new GraphicsPath())
        {
            p.AddArc(x,y,r,r,180,90);p.AddArc(x+w-r,y,r,r,270,90);
            p.AddArc(x+w-r,y+h-r,r,r,0,90);p.AddArc(x,y+h-r,r,r,90,90);p.CloseFigure();
            g.FillPath(b,p);
        }
    }
    static void Badge()
    {
        Box(Ink,2,2,56,54,13); Box(White,5,5,50,48,9);
        Line(Ink,2,5,15,55,15);
        Dot(0xfe6177,11,10,2);Dot(Gold,17,10,2);Dot(0x22c69e,23,10,2);
        Box(0x248bea,8,18,44,31,6);
        Poly(Gold,2,24,22,42,33,24,44);
        Box(Ink,27,36,36,26,10);Box(0x62ebd0,30,39,30,20,7);
        Line(Ink,3,35,49,43,49);Line(Ink,3,39,45,39,53);
        Dot(Ink,50,51,2.4f);Dot(Ink,55,46,2.4f);
    }
    static void Hero()
    {
        g.Clear(C(0xeef7fc));
        for(int i=-160;i<350;i+=16)
        {
            Line(0xd3e6ef,.45f,i,0,i+240,132);
            Line(0xd3e6ef,.45f,i,132,i+240,0);
        }
        // Axonometric gaming desk, with a second media display.
        Poly(0xc9dfea,0,6,87,96,43,173,83,82,131);
        Poly(0x7e9bb1,1,8,80,82,118,172,74,172,82,82,127,8,89);
        Poly(0xb3c9d6,.8f,8,80,82,118,82,127,8,89);
        Poly(White,1,8,80,98,36,172,74,82,119);
        Line(0x40ccc8,1.8f,85,121,169,80);
        for(int i=0;i<6;i++) Line(0x597688,.9f,15+4*i,87+2*i,15+4*i,89+2*i);
        Poly(0x8da5b9,.8f,40,78,60,68,80,78,60,89);
        Poly(0x4c647e,1,55,60,64,64,64,79,56,75);
        var previous=g.Save();
        g.TranslateTransform(-5,0);
        g.ScaleTransform(1,0.91f);
        // Monitor faces the viewer, with a canyon and a reticle.
        Poly(0x86a6bc,1,28,8,33,6,110,43,110,90,105,93,28,55);
        Poly(Ink,1,28,8,105,45,105,93,28,56);
        Poly(0x72dcff,0,31,13,102,47,102,87,31,53);
        Dot(0xffe29c,78,44,6);
        Poly(0x518bdc,0,31,40,47,34,56,46,71,42,88,64,102,61,102,87,31,53);
        Poly(0xef8c65,0,31,25,44,31,44,43,50,46,50,55,56,58,56,65,31,53);
        Poly(0xfebe83,0,44,31,49,30,49,40,56,43,56,51,62,54,62,62,56,65,56,58,50,55,50,46,44,43);
        Poly(0xe48162,0,102,51,92,53,92,61,86,63,86,70,75,75,102,87);
        Poly(0xffc385,0,92,53,87,51,87,59,80,61,80,68,70,73,75,75,86,70,86,63,92,61);
        Poly(0x334c7c,0,31,48,48,54,56,64,71,68,82,69,102,80,102,87,31,53);
        Line(White,1,65,47,65,50);Line(White,1,65,54,65,57);
        Line(White,1,60,52,63,52);Line(White,1,67,52,70,52);
        Line(Mint,1.3f,34,51,45,56);Line(White,1,94,79,99,81);
        g.Restore(previous);
        Poly(0x728aa5,.9f,106,32,148,12,152,14,152,60,110,81,106,78);
        Poly(Dark,1,106,32,148,12,148,58,106,78);
        Poly(0x3986dc,0,109,35,145,18,145,54,109,72);
        Poly(0x68b2f3,0,109,35,145,18,145,24,109,41);
        Dot(White,113,36,1.2f);Dot(Mint,117,34,1.2f);
        Poly(Gold,1,123,39,137,41,123,54);
        Line(White,1,113,64,141,51);Line(Mint,1.5f,113,64,126,58);Dot(White,126,58,1.5f);
        Poly(0x273f5c,1,127,62,145,54,164,63,164,77,145,87,127,78);
        Poly(0x678498,.8f,127,62,145,53,164,62,145,71);
        Poly(0x44617e,.8f,145,71,164,62,164,77,145,87);
        for(int i=0;i<5;i++) Line(0xa2bacb,.7f,134+2*i,62+i,146+2*i,56+i);
        Dot(Mint,151,76,3.6f);Dot(Ink,151,76,2.2f);Dot(Gold,158,72,3.6f);Dot(Ink,158,72,2.2f);
        for(int i=0;i<5;i++) Line(0x7190a8,.9f,130+2*i,67+i,130+2*i,76+i);
        Poly(Dark,1,35,82,54,73,97,94,78,104);
        for(int j=0;j<4;j++) for(int i=0;i<10;i++)
        {
            float x=54+i*4-j*4,y=75+i*2+j*2;
            Poly(i==0||j==3?Mint:White,0,x,y,x+3,y+1.5f,x,y+3,x-3,y+1.5f);
        }
        Poly(0x7494af,.8f,96,90,113,81,130,89,113,99);
        Poly(White,.8f,104,89,108,85,114,85,119,88,119,91,114,94,109,93);
        Line(Dark,1,114,86,111,89);
        Line(Ink,.9f,52,75,48,72,41,71,39,68,42,66);
    }
    static Bitmap Render(int w,int h,bool badge)
    {
        var b=new Bitmap(w,h);
        using(g=Graphics.FromImage(b))
        {
            g.SmoothingMode=SmoothingMode.AntiAlias;
            g.ScaleTransform((float)w/(badge?64:180),(float)h/(badge?64:132));
            if(badge) Badge(); else Hero();
        }
        return b;
    }
    public static void Main()
    {
        using(var hero=Render(720,528,false)) hero.Save("obj/hero.png",ImageFormat.Png);
        using(var icon=Render(256,256,true)) icon.Save("obj/badge.png",ImageFormat.Png);
        int[] sizes={16,24,32,48,64,128,256};
        using(var file=new BinaryWriter(File.Create("../src/GameBreak.ico")))
        using(var data=new MemoryStream())
        {
            file.Write((short)0);file.Write((short)1);file.Write((short)sizes.Length);
            foreach(int size in sizes)
            using(var image=Render(size,size,true))
            {
                int offset=(int)data.Length;
                using(var png=new MemoryStream()) { image.Save(png,ImageFormat.Png); png.WriteTo(data); }
                file.Write((byte)size);file.Write((byte)size);file.Write((short)0);file.Write((short)1);file.Write((short)32);
                file.Write((int)data.Length-offset);file.Write(6+16*sizes.Length+offset);
            }
            file.Write(data.ToArray());
        }
    }
}
