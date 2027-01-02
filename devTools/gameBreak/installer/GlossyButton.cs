using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace GameBreakSetup
{
	internal class GlossyButton : Button
	{
		private bool _hover;

		private bool _press;

		public Color TopColor { get; set; }

		public Color BottomColor { get; set; }

		public Color HoverTop { get; set; }

		public Color HoverBottom { get; set; }

		public Color BorderCol { get; set; }

		public int CornerRadius { get; set; }

		public GlossyButton()
		{
			TopColor = Color.FromArgb(62, 208, 110);
			BottomColor = Color.FromArgb(18, 158, 70);
			HoverTop = Color.FromArgb(84, 224, 130);
			HoverBottom = Color.FromArgb(26, 176, 82);
			BorderCol = Color.FromArgb(14, 116, 50);
			CornerRadius = 8;
			Cursor = Cursors.Hand;
			SetStyle(ControlStyles.UserPaint | ControlStyles.SupportsTransparentBackColor | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true);
			BackColor = Color.Transparent;
		}

		protected override void OnMouseEnter(EventArgs e)
		{
			_hover = true;
			Invalidate();
			base.OnMouseEnter(e);
		}

		protected override void OnMouseLeave(EventArgs e)
		{
			_hover = false;
			_press = false;
			Invalidate();
			base.OnMouseLeave(e);
		}

		protected override void OnMouseDown(MouseEventArgs e)
		{
			if (e.Button == MouseButtons.Left)
			{
				_press = true;
				Invalidate();
			}
			base.OnMouseDown(e);
		}

		protected override void OnMouseUp(MouseEventArgs e)
		{
			_press = false;
			Invalidate();
			base.OnMouseUp(e);
		}

		public static GraphicsPath RoundRect(Rectangle r, int rad)
		{
			GraphicsPath graphicsPath = new GraphicsPath();
			int num = Math.Max(2, rad * 2);
			graphicsPath.AddArc(r.X, r.Y, num, num, 180f, 90f);
			graphicsPath.AddArc(r.Right - num, r.Y, num, num, 270f, 90f);
			graphicsPath.AddArc(r.Right - num, r.Bottom - num, num, num, 0f, 90f);
			graphicsPath.AddArc(r.X, r.Bottom - num, num, num, 90f, 90f);
			graphicsPath.CloseFigure();
			return graphicsPath;
		}

		protected override void OnPaint(PaintEventArgs e)
		{
			Graphics graphics = e.Graphics;
			graphics.SmoothingMode = SmoothingMode.AntiAlias;
			graphics.Clear((base.Parent != null) ? base.Parent.BackColor : Color.White);
			Rectangle rectangle = new Rectangle(1, (!_press) ? 1 : 2, base.Width - 3, base.Height - 4);
			if (rectangle.Width <= 4 || rectangle.Height <= 4)
			{
				return;
			}
			using (GraphicsPath path = RoundRect(rectangle, CornerRadius))
			{
				Color color = ((!base.Enabled) ? Color.FromArgb(196, 204, 210) : (_press ? BottomColor : (_hover ? HoverTop : TopColor)));
				Color color2 = ((!base.Enabled) ? Color.FromArgb(164, 172, 180) : (_press ? TopColor : (_hover ? HoverBottom : BottomColor)));
				using (LinearGradientBrush brush = new LinearGradientBrush(rectangle, color, color2, LinearGradientMode.Vertical))
				{
					graphics.FillPath(brush, path);
				}
				if (base.Enabled && !_press)
				{
					Rectangle rectangle2 = new Rectangle(rectangle.X + 2, rectangle.Y + 2, rectangle.Width - 4, rectangle.Height / 2 - 2);
					if (rectangle2.Width > 0 && rectangle2.Height > 0)
					{
						using (GraphicsPath path2 = RoundRect(rectangle2, Math.Max(2, CornerRadius - 2)))
						{
							using (LinearGradientBrush brush2 = new LinearGradientBrush(rectangle2, Color.FromArgb(125, 255, 255, 255), Color.FromArgb(18, 255, 255, 255), LinearGradientMode.Vertical))
							{
								graphics.FillPath(brush2, path2);
							}
						}
					}
				}
				using (Pen pen = new Pen((!base.Enabled) ? Color.FromArgb(140, 148, 156) : BorderCol, 1.5f))
				{
					graphics.DrawPath(pen, path);
				}
			}
			TextRenderer.DrawText(graphics, Text, Font, rectangle, base.Enabled ? ForeColor : Color.WhiteSmoke, TextFormatFlags.HorizontalCenter | TextFormatFlags.SingleLine | TextFormatFlags.VerticalCenter);
		}
	}
}
