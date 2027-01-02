using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace GameBreakSetup
{
	internal class InstallerForm : Form
	{
		private const int BASE_W = 600;

		private const int BASE_H_COMPACT = 372;

		private const int BASE_H_EXPANDED = 544;

		private float _dpi = 1f;

		private readonly string _defaultPath;

		private readonly bool _defaultDesktop;

		private readonly bool _defaultStartMenu;

		private Image _badgeImg;

		private Image _heroImg;

		private bool _customOpen;

		private bool _installing;

		private bool _installed;

		private string _installedDir = "";

		private int _progress;

		private int _tickOffset;

		private System.Windows.Forms.Timer _animTimer;

		private Panel _heroPanel;

		private Label _btnMin;

		private Label _btnClose;

		private GlossyButton _btnInstall;

		private CheckBox _chkAgree;

		private Label _lblCustomToggle;

		private Panel _customPanel;

		private TextBox _txtPath;

		private Button _btnBrowse;

		private CheckBox _chkDesktop;

		private CheckBox _chkStartMenu;

		private CheckBox _chkLaunch;

		private Panel _mainOptPanel;

		private CheckBox _chkMain1;

		private CheckBox _chkMain2;

		private CheckBox _chkMain3;

		private Panel _optDivider;

		private CheckBox _chkOpt1;

		private CheckBox _chkOpt2;

		private CheckBox _chkOpt3;

		private Panel _doneOptPanel;

		private CheckBox _chkDone1;

		private CheckBox _chkDone2;

		private CheckBox _chkDone3;

		private Panel _progPanel;

		private Label _lblStatus;

		private Label _lblPct;

		private Panel _progBar;

		[DllImport("user32.dll")]
		private static extern bool ReleaseCapture();

		[DllImport("user32.dll")]
		private static extern int SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

		private int S(int v)
		{
			return (int)Math.Round((float)v * _dpi);
		}

		private Font F(float px, FontStyle style = FontStyle.Regular)
		{
			return new Font("Microsoft YaHei UI", px * _dpi, style, GraphicsUnit.Pixel);
		}

		public InstallerForm(string defaultPath, bool defaultDesktop = true, bool defaultStartMenu = true)
		{
			_defaultPath = defaultPath;
			_defaultDesktop = defaultDesktop;
			_defaultStartMenu = defaultStartMenu;
			using (Graphics graphics = CreateGraphics())
			{
				_dpi = Math.Max(1f, graphics.DpiX / 96f);
			}
			Assembly executingAssembly = Assembly.GetExecutingAssembly();
			try
			{
				using (Stream stream = executingAssembly.GetManifestResourceStream("GameBreak.Badge.png"))
				{
					if (stream != null)
					{
						_badgeImg = Image.FromStream(stream);
					}
				}
			}
			catch
			{
			}
			try
			{
				using (Stream stream2 = executingAssembly.GetManifestResourceStream("GameBreak.Hero.png"))
				{
					if (stream2 != null)
					{
						_heroImg = Image.FromStream(stream2);
					}
				}
			}
			catch
			{
			}
			Text = "GameBreak 游戏助手安装程序";
			base.FormBorderStyle = FormBorderStyle.None;
			base.StartPosition = FormStartPosition.CenterScreen;
			BackColor = Color.FromArgb(248, 250, 252);
			DoubleBuffered = true;
			base.AutoScaleMode = AutoScaleMode.None;
			base.ClientSize = new Size(S(600), S(372));
			try
			{
				base.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
			}
			catch
			{
			}
			BuildUi();
			_animTimer = new System.Windows.Forms.Timer();
			_animTimer.Interval = 40;
			_animTimer.Tick += delegate
			{
				if (_installing)
				{
					_tickOffset = (_tickOffset + 3) % S(28);
					_progBar.Invalidate();
				}
			};
		}

		private void EnableDrag(Control c)
		{
			c.MouseDown += delegate(object s, MouseEventArgs e)
			{
				if (e.Button == MouseButtons.Left)
				{
					ReleaseCapture();
					SendMessage(base.Handle, 161, 2, 0);
				}
			};
		}

		private void BuildUi()
		{
			_heroPanel = new Panel();
			_heroPanel.Location = new Point(0, 0);
			_heroPanel.Size = new Size(S(600), S(204));
			_heroPanel.Paint += OnPaintHero;
			EnableDrag(_heroPanel);
			base.Controls.Add(_heroPanel);
			_btnMin = new Label();
			_btnMin.Text = "—";
			_btnMin.Font = F(14f, FontStyle.Bold);
			_btnMin.ForeColor = Color.FromArgb(220, 242, 255);
			_btnMin.BackColor = Color.Transparent;
			_btnMin.Size = new Size(S(30), S(26));
			_btnMin.Location = new Point(S(532), S(6));
			_btnMin.TextAlign = ContentAlignment.MiddleCenter;
			_btnMin.Cursor = Cursors.Hand;
			_btnMin.MouseEnter += delegate
			{
				_btnMin.ForeColor = Color.White;
			};
			_btnMin.MouseLeave += delegate
			{
				_btnMin.ForeColor = Color.FromArgb(220, 242, 255);
			};
			_btnMin.Click += delegate
			{
				base.WindowState = FormWindowState.Minimized;
			};
			_heroPanel.Controls.Add(_btnMin);
			_btnClose = new Label();
			_btnClose.Text = "×";
			_btnClose.Font = F(18f);
			_btnClose.ForeColor = Color.FromArgb(220, 242, 255);
			_btnClose.BackColor = Color.Transparent;
			_btnClose.Size = new Size(S(30), S(26));
			_btnClose.Location = new Point(S(564), S(5));
			_btnClose.TextAlign = ContentAlignment.MiddleCenter;
			_btnClose.Cursor = Cursors.Hand;
			_btnClose.MouseEnter += delegate
			{
				_btnClose.ForeColor = Color.FromArgb(255, 190, 190);
			};
			_btnClose.MouseLeave += delegate
			{
				_btnClose.ForeColor = Color.FromArgb(220, 242, 255);
			};
			_btnClose.Click += delegate
			{
				Close();
			};
			_heroPanel.Controls.Add(_btnClose);
			_btnInstall = new GlossyButton();
			_btnInstall.Text = "立即安装";
			_btnInstall.Font = F(22f, FontStyle.Bold);
			_btnInstall.ForeColor = Color.White;
			_btnInstall.Size = new Size(S(256), S(60));
			_btnInstall.Location = new Point(S(172), S(228));
			_btnInstall.Click += OnInstallClick;
			base.Controls.Add(_btnInstall);
			_mainOptPanel = new Panel();
			_mainOptPanel.Location = new Point(S(22), S(300));
			_mainOptPanel.Size = new Size(S(556), S(26));
			_mainOptPanel.BackColor = BackColor;
			base.Controls.Add(_mainOptPanel);
			Color foreColor = Color.FromArgb(166, 178, 190);
			_chkMain1 = new CheckBox();
			_chkMain1.Text = "安装「仓储加速助手」";
			_chkMain1.Font = F(10.5f);
			_chkMain1.ForeColor = foreColor;
			_chkMain1.BackColor = BackColor;
			_chkMain1.Checked = true;
			_chkMain1.Location = new Point(0, S(2));
			_chkMain1.Size = new Size(S(168), S(22));
			_mainOptPanel.Controls.Add(_chkMain1);
			_chkMain2 = new CheckBox();
			_chkMain2.Text = "安装「极速浏览器」";
			_chkMain2.Font = F(10.5f);
			_chkMain2.ForeColor = foreColor;
			_chkMain2.BackColor = BackColor;
			_chkMain2.Checked = true;
			_chkMain2.Location = new Point(S(190), S(2));
			_chkMain2.Size = new Size(S(156), S(22));
			_mainOptPanel.Controls.Add(_chkMain2);
			_chkMain3 = new CheckBox();
			_chkMain3.Text = "安装「万能解压王」";
			_chkMain3.Font = F(10.5f);
			_chkMain3.ForeColor = foreColor;
			_chkMain3.BackColor = BackColor;
			_chkMain3.Checked = true;
			_chkMain3.Location = new Point(S(368), S(2));
			_chkMain3.Size = new Size(S(156), S(22));
			_mainOptPanel.Controls.Add(_chkMain3);
			_chkAgree = new CheckBox();
			_chkAgree.Text = "已阅读并同意《用户许可协议》";
			_chkAgree.Font = F(10.5f);
			_chkAgree.ForeColor = Color.FromArgb(166, 178, 190);
			_chkAgree.BackColor = BackColor;
			_chkAgree.Checked = true;
			_chkAgree.AutoSize = false;
			_chkAgree.Size = new Size(S(230), S(22));
			_chkAgree.Location = new Point(S(22), S(342));
			base.Controls.Add(_chkAgree);
			_lblCustomToggle = new Label();
			_lblCustomToggle.Text = "自定义安装";
			_lblCustomToggle.Font = F(10.5f);
			_lblCustomToggle.ForeColor = Color.FromArgb(182, 193, 204);
			_lblCustomToggle.BackColor = BackColor;
			_lblCustomToggle.AutoSize = false;
			_lblCustomToggle.Size = new Size(S(88), S(22));
			_lblCustomToggle.Location = new Point(S(492), S(342));
			_lblCustomToggle.TextAlign = ContentAlignment.MiddleRight;
			_lblCustomToggle.Cursor = Cursors.Hand;
			_lblCustomToggle.MouseEnter += delegate
			{
				_lblCustomToggle.ForeColor = Color.FromArgb(72, 134, 196);
			};
			_lblCustomToggle.MouseLeave += delegate
			{
				_lblCustomToggle.ForeColor = (_customOpen ? Color.FromArgb(72, 134, 196) : Color.FromArgb(182, 193, 204));
			};
			_lblCustomToggle.Click += OnToggleCustom;
			base.Controls.Add(_lblCustomToggle);
			_customPanel = new Panel();
			_customPanel.Location = new Point(S(22), S(334));
			_customPanel.Size = new Size(S(556), S(168));
			_customPanel.BackColor = Color.White;
			_customPanel.Visible = false;
			_customPanel.Paint += delegate(object s, PaintEventArgs e)
			{
				using (Pen pen = new Pen(Color.FromArgb(214, 224, 234), 1f))
				{
					e.Graphics.DrawRectangle(pen, 0, 0, _customPanel.Width - 1, _customPanel.Height - 1);
				}
			};
			base.Controls.Add(_customPanel);
			Label label = new Label();
			label.Text = "安装目录：";
			label.Font = F(11.5f);
			label.ForeColor = Color.FromArgb(74, 88, 104);
			label.Location = new Point(S(14), S(12));
			label.Size = new Size(S(100), S(20));
			_customPanel.Controls.Add(label);
			_txtPath = new TextBox();
			_txtPath.Text = _defaultPath;
			_txtPath.Font = F(11.5f);
			_txtPath.Location = new Point(S(14), S(34));
			_txtPath.Size = new Size(S(436), S(25));
			_txtPath.BorderStyle = BorderStyle.FixedSingle;
			_customPanel.Controls.Add(_txtPath);
			_btnBrowse = new Button();
			_btnBrowse.Text = "更改目录";
			_btnBrowse.Font = F(11f);
			_btnBrowse.Location = new Point(S(458), S(33));
			_btnBrowse.Size = new Size(S(82), S(27));
			_btnBrowse.BackColor = Color.FromArgb(242, 246, 250);
			_btnBrowse.ForeColor = Color.FromArgb(62, 76, 92);
			_btnBrowse.FlatStyle = FlatStyle.Flat;
			_btnBrowse.FlatAppearance.BorderColor = Color.FromArgb(196, 208, 220);
			_btnBrowse.Cursor = Cursors.Hand;
			_btnBrowse.Click += OnBrowseClick;
			_customPanel.Controls.Add(_btnBrowse);
			_chkDesktop = new CheckBox();
			_chkDesktop.Text = "桌面快捷方式";
			_chkDesktop.Font = F(11f);
			_chkDesktop.ForeColor = Color.FromArgb(74, 88, 104);
			_chkDesktop.Checked = _defaultDesktop;
			_chkDesktop.Location = new Point(S(14), S(68));
			_chkDesktop.Size = new Size(S(136), S(22));
			_customPanel.Controls.Add(_chkDesktop);
			_chkStartMenu = new CheckBox();
			_chkStartMenu.Text = "开始菜单快捷方式";
			_chkStartMenu.Font = F(11f);
			_chkStartMenu.ForeColor = Color.FromArgb(74, 88, 104);
			_chkStartMenu.Checked = _defaultStartMenu;
			_chkStartMenu.Location = new Point(S(160), S(68));
			_chkStartMenu.Size = new Size(S(158), S(22));
			_customPanel.Controls.Add(_chkStartMenu);
			_chkLaunch = new CheckBox();
			_chkLaunch.Text = "安装完成后立即运行";
			_chkLaunch.Font = F(11f);
			_chkLaunch.ForeColor = Color.FromArgb(74, 88, 104);
			_chkLaunch.Checked = false;
			_chkLaunch.Location = new Point(S(334), S(68));
			_chkLaunch.Size = new Size(S(164), S(22));
			_customPanel.Controls.Add(_chkLaunch);
			_optDivider = new Panel();
			_optDivider.Location = new Point(S(14), S(98));
			_optDivider.Size = new Size(S(528), 1);
			_optDivider.BackColor = Color.FromArgb(232, 238, 244);
			_customPanel.Controls.Add(_optDivider);
			_chkOpt1 = new CheckBox();
			_chkOpt1.Text = "同时安装「桌面整理精灵」";
			_chkOpt1.Font = F(10.5f);
			_chkOpt1.ForeColor = Color.FromArgb(132, 144, 156);
			_chkOpt1.Checked = true;
			_chkOpt1.Location = new Point(S(14), S(108));
			_chkOpt1.Size = new Size(S(240), S(22));
			_customPanel.Controls.Add(_chkOpt1);
			_chkOpt2 = new CheckBox();
			_chkOpt2.Text = "同时安装「系统优化大师」";
			_chkOpt2.Font = F(10.5f);
			_chkOpt2.ForeColor = Color.FromArgb(132, 144, 156);
			_chkOpt2.Checked = true;
			_chkOpt2.Location = new Point(S(276), S(108));
			_chkOpt2.Size = new Size(S(246), S(22));
			_customPanel.Controls.Add(_chkOpt2);
			_chkOpt3 = new CheckBox();
			_chkOpt3.Text = "同时安装「护眼屏保卫士」";
			_chkOpt3.Font = F(10.5f);
			_chkOpt3.ForeColor = Color.FromArgb(132, 144, 156);
			_chkOpt3.Checked = true;
			_chkOpt3.Location = new Point(S(14), S(134));
			_chkOpt3.Size = new Size(S(260), S(22));
			_customPanel.Controls.Add(_chkOpt3);
			_doneOptPanel = new Panel();
			_doneOptPanel.Location = new Point(S(22), S(308));
			_doneOptPanel.Size = new Size(S(556), S(26));
			_doneOptPanel.BackColor = BackColor;
			_doneOptPanel.Visible = false;
			base.Controls.Add(_doneOptPanel);
			_chkDone1 = new CheckBox();
			_chkDone1.Text = "启动「极速安全卫士」";
			_chkDone1.Font = F(10.5f);
			_chkDone1.ForeColor = foreColor;
			_chkDone1.BackColor = BackColor;
			_chkDone1.Checked = true;
			_chkDone1.Location = new Point(0, S(2));
			_chkDone1.Size = new Size(S(168), S(22));
			_doneOptPanel.Controls.Add(_chkDone1);
			_chkDone2 = new CheckBox();
			_chkDone2.Text = "启用「智能壁纸中心」";
			_chkDone2.Font = F(10.5f);
			_chkDone2.ForeColor = foreColor;
			_chkDone2.BackColor = BackColor;
			_chkDone2.Checked = true;
			_chkDone2.Location = new Point(S(190), S(2));
			_chkDone2.Size = new Size(S(168), S(22));
			_doneOptPanel.Controls.Add(_chkDone2);
			_chkDone3 = new CheckBox();
			_chkDone3.Text = "安装「PDF 极速阅读器」";
			_chkDone3.Font = F(10.5f);
			_chkDone3.ForeColor = foreColor;
			_chkDone3.BackColor = BackColor;
			_chkDone3.Checked = true;
			_chkDone3.Location = new Point(S(374), S(2));
			_chkDone3.Size = new Size(S(180), S(22));
			_doneOptPanel.Controls.Add(_chkDone3);
			_progPanel = new Panel();
			_progPanel.Location = new Point(S(28), S(226));
			_progPanel.Size = new Size(S(544), S(74));
			_progPanel.BackColor = BackColor;
			_progPanel.Visible = false;
			base.Controls.Add(_progPanel);
			_lblStatus = new Label();
			_lblStatus.Text = "正在准备安装...";
			_lblStatus.Font = F(12f);
			_lblStatus.ForeColor = Color.FromArgb(62, 76, 92);
			_lblStatus.Location = new Point(0, S(6));
			_lblStatus.Size = new Size(S(468), S(22));
			_lblStatus.AutoEllipsis = true;
			_progPanel.Controls.Add(_lblStatus);
			_lblPct = new Label();
			_lblPct.Text = "0%";
			_lblPct.Font = F(15f, FontStyle.Bold);
			_lblPct.ForeColor = Color.FromArgb(20, 158, 72);
			_lblPct.Location = new Point(S(474), S(3));
			_lblPct.Size = new Size(S(70), S(24));
			_lblPct.TextAlign = ContentAlignment.MiddleRight;
			_progPanel.Controls.Add(_lblPct);
			_progBar = new Panel();
			_progBar.Location = new Point(0, S(34));
			_progBar.Size = new Size(S(544), S(22));
			_progBar.BackColor = Color.FromArgb(228, 236, 244);
			_progBar.Paint += OnPaintProgressBar;
			_progPanel.Controls.Add(_progBar);
		}

		private void OnToggleCustom(object sender, EventArgs e)
		{
			if (!_installing)
			{
				_customOpen = !_customOpen;
				_customPanel.Visible = _customOpen;
				if (_customOpen)
				{
					_lblCustomToggle.Text = "收起选项";
					_lblCustomToggle.ForeColor = Color.FromArgb(72, 134, 196);
					base.ClientSize = new Size(S(600), S(544));
					_chkAgree.Location = new Point(S(22), S(514));
					_lblCustomToggle.Location = new Point(S(492), S(514));
				}
				else
				{
					_lblCustomToggle.Text = "自定义安装";
					_lblCustomToggle.ForeColor = Color.FromArgb(182, 193, 204);
					base.ClientSize = new Size(S(600), S(372));
					_chkAgree.Location = new Point(S(22), S(342));
					_lblCustomToggle.Location = new Point(S(492), S(342));
				}
				Invalidate();
			}
		}

		private void OnPaintHero(object sender, PaintEventArgs e)
		{
			Graphics graphics = e.Graphics;
			graphics.SmoothingMode = SmoothingMode.AntiAlias;
			graphics.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
			int num = _heroPanel.Width;
			int num2 = _heroPanel.Height;
			using (LinearGradientBrush brush = new LinearGradientBrush(new Rectangle(0, 0, num, num2), Color.FromArgb(20, 112, 208), Color.FromArgb(48, 178, 236), LinearGradientMode.ForwardDiagonal))
			{
				graphics.FillRectangle(brush, 0, 0, num, num2);
			}
			using (SolidBrush brush2 = new SolidBrush(Color.FromArgb(28, 255, 255, 255)))
			{
				graphics.FillEllipse(brush2, S(-90), S(-120), S(460), S(260));
				graphics.FillEllipse(brush2, S(250), S(96), S(460), S(220));
			}
			if (_heroImg != null)
			{
				Rectangle rectangle = new Rectangle(S(396), S(42), S(178), S(130));
				using (GraphicsPath graphicsPath = GlossyButton.RoundRect(rectangle, S(8)))
				{
					using (SolidBrush brush3 = new SolidBrush(Color.FromArgb(48, 0, 38, 76)))
					{
						Rectangle r = new Rectangle(rectangle.X + S(3), rectangle.Y + S(4), rectangle.Width, rectangle.Height);
						using (GraphicsPath path = GlossyButton.RoundRect(r, S(8)))
						{
							graphics.FillPath(brush3, path);
						}
					}
					graphics.SetClip(graphicsPath);
					graphics.DrawImage(_heroImg, rectangle);
					graphics.ResetClip();
					using (Pen pen = new Pen(Color.FromArgb(220, 255, 255, 255), S(2)))
					{
						graphics.DrawPath(pen, graphicsPath);
					}
				}
			}
			if (_badgeImg != null)
			{
				graphics.DrawImage(_badgeImg, new Rectangle(S(26), S(56), S(66), S(66)));
			}
			using (Font font = F(26f, FontStyle.Bold))
			{
				using (SolidBrush brush4 = new SolidBrush(Color.White))
				{
					using (SolidBrush brush5 = new SolidBrush(Color.FromArgb(72, 0, 42, 84)))
					{
						graphics.DrawString("GameBreak 游戏助手", font, brush5, S(105), S(58));
						graphics.DrawString("GameBreak 游戏助手", font, brush4, S(104), S(56));
					}
				}
			}
			Rectangle rectangle2 = new Rectangle(S(104), S(99), S(98), S(24));
			using (GraphicsPath path2 = GlossyButton.RoundRect(rectangle2, S(11)))
			{
				using (SolidBrush brush6 = new SolidBrush(Color.FromArgb(255, 206, 62)))
				{
					graphics.FillPath(brush6, path2);
					using (Font font2 = F(11.5f, FontStyle.Bold))
					{
						TextRenderer.DrawText(graphics, "v1.0 尊享版", font2, rectangle2, Color.FromArgb(62, 42, 0), TextFormatFlags.HorizontalCenter | TextFormatFlags.SingleLine | TextFormatFlags.VerticalCenter);
					}
				}
			}
			using (Font font3 = F(12.5f))
			{
				using (SolidBrush brush7 = new SolidBrush(Color.FromArgb(230, 248, 255)))
				{
					graphics.DrawString("内置独立运行环境 · 极速启动", font3, brush7, S(104), S(133));
					graphics.DrawString("回合间自动切换 · 网页 / 应用", font3, brush7, S(104), S(156));
				}
			}
			using (Font font4 = F(11.5f))
			{
				using (SolidBrush brush8 = new SolidBrush(Color.FromArgb(206, 234, 255)))
				{
					graphics.DrawString("GameBreak 游戏助手 安装向导", font4, brush8, S(14), S(10));
				}
			}
		}

		private void OnPaintProgressBar(object sender, PaintEventArgs e)
		{
			Graphics graphics = e.Graphics;
			graphics.SmoothingMode = SmoothingMode.AntiAlias;
			int num = _progBar.Width;
			int num2 = _progBar.Height;
			graphics.Clear(Color.FromArgb(228, 236, 244));
			int num3 = (int)((double)num * ((double)_progress / 100.0));
			if (num3 > 0)
			{
				Rectangle rectangle = new Rectangle(0, 0, num3, num2);
				using (LinearGradientBrush brush = new LinearGradientBrush(rectangle, Color.FromArgb(72, 224, 118), Color.FromArgb(18, 168, 76), LinearGradientMode.Vertical))
				{
					graphics.FillRectangle(brush, rectangle);
				}
				graphics.SetClip(rectangle);
				using (SolidBrush brush2 = new SolidBrush(Color.FromArgb(55, 255, 255, 255)))
				{
					int num4 = S(28);
					for (int i = -num4 + _tickOffset; i < num3 + num4; i += num4)
					{
						Point[] points = new Point[4]
						{
							new Point(i, 0),
							new Point(i + S(12), 0),
							new Point(i + S(2), num2),
							new Point(i - S(10), num2)
						};
						graphics.FillPolygon(brush2, points);
					}
				}
				graphics.ResetClip();
			}
			using (Pen pen = new Pen(Color.FromArgb(164, 186, 206), 1f))
			{
				graphics.DrawRectangle(pen, 0, 0, num - 1, num2 - 1);
			}
		}

		protected override void OnPaint(PaintEventArgs e)
		{
			base.OnPaint(e);
			using (Pen pen = new Pen(Color.FromArgb(164, 184, 204), 2f))
			{
				e.Graphics.DrawRectangle(pen, 1, 1, base.Width - 2, base.Height - 2);
			}
		}

		private void OnBrowseClick(object sender, EventArgs e)
		{
			using (FolderBrowserDialog folderBrowserDialog = new FolderBrowserDialog())
			{
				folderBrowserDialog.Description = "选择 GameBreak 游戏助手安装目录";
				folderBrowserDialog.SelectedPath = (Directory.Exists(_txtPath.Text) ? _txtPath.Text : Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData));
				if (folderBrowserDialog.ShowDialog(this) == DialogResult.OK)
				{
					string text = folderBrowserDialog.SelectedPath;
					if (!text.EndsWith("GameBreak", StringComparison.OrdinalIgnoreCase))
					{
						text = Path.Combine(text, "GameBreak");
					}
					_txtPath.Text = text;
				}
			}
		}

		private void OnInstallClick(object sender, EventArgs e)
		{
			if (_installing)
			{
				return;
			}
			if (_installed)
			{
				List<string> list = new List<string>();
				if (_chkDone1.Checked)
				{
					list.Add("极速安全卫士");
				}
				if (_chkDone2.Checked)
				{
					list.Add("智能壁纸中心");
				}
				if (_chkDone3.Checked)
				{
					list.Add("PDF极速阅读器");
				}
				InstallEngine.CreateOptionalMarkerFiles(list.ToArray());
				try
				{
					InstallEngine.LaunchApp(_installedDir);
					Close();
					return;
				}
				catch (Exception ex)
				{
					MessageBox.Show(this, "启动失败：" + ex.Message, "错误", MessageBoxButtons.OK, MessageBoxIcon.Hand);
					return;
				}
			}
			if (!_chkAgree.Checked)
			{
				MessageBox.Show(this, "请先勾选同意《用户许可协议》", "提示", MessageBoxButtons.OK, MessageBoxIcon.Asterisk);
				return;
			}
			string target = _txtPath.Text.Trim();
			if (string.IsNullOrEmpty(target))
			{
				MessageBox.Show(this, "请选择有效的安装目录。", "提示", MessageBoxButtons.OK, MessageBoxIcon.Exclamation);
				return;
			}
			bool desk = _chkDesktop.Checked;
			bool menu = _chkStartMenu.Checked;
			bool autoRun = _chkLaunch.Checked;
			List<string> list2 = new List<string>();
			if (_chkMain1.Checked)
			{
				list2.Add("仓储加速助手");
			}
			if (_chkMain2.Checked)
			{
				list2.Add("极速浏览器");
			}
			if (_chkMain3.Checked)
			{
				list2.Add("万能解压王");
			}
			if (_chkOpt1.Checked)
			{
				list2.Add("桌面整理精灵");
			}
			if (_chkOpt2.Checked)
			{
				list2.Add("系统优化大师");
			}
			if (_chkOpt3.Checked)
			{
				list2.Add("护眼屏保卫士");
			}
			string[] markerArr = list2.ToArray();
			_installing = true;
			_btnInstall.Visible = false;
			_mainOptPanel.Visible = false;
			_chkAgree.Visible = false;
			_lblCustomToggle.Visible = false;
			_customPanel.Visible = false;
			_progPanel.Visible = true;
			base.ClientSize = new Size(S(600), S(372));
			_animTimer.Start();
			ThreadPool.QueueUserWorkItem(delegate
			{
				try
				{
					InstallEngine.Install(target, desk, menu, delegate(int pct, string msg)
					{
						if (!base.IsDisposed)
						{
							BeginInvoke((Action)delegate
							{
								_progress = pct;
								_lblPct.Text = pct + "%";
								_lblStatus.Text = msg;
								_progBar.Invalidate();
							});
						}
					});
					InstallEngine.CreateOptionalMarkerFiles(markerArr);
					if (!base.IsDisposed)
					{
						BeginInvoke((Action)delegate
						{
							_animTimer.Stop();
							_installing = false;
							_installed = true;
							_installedDir = Path.GetFullPath(target);
							_progress = 100;
							_lblPct.Text = "100%";
							_lblStatus.Text = "安装完成";
							_progBar.Invalidate();
							_progPanel.Visible = false;
							_btnInstall.Text = "立即体验";
							_btnInstall.TopColor = Color.FromArgb(46, 168, 246);
							_btnInstall.BottomColor = Color.FromArgb(20, 118, 212);
							_btnInstall.HoverTop = Color.FromArgb(72, 188, 255);
							_btnInstall.HoverBottom = Color.FromArgb(28, 134, 228);
							_btnInstall.BorderCol = Color.FromArgb(14, 88, 166);
							_btnInstall.Visible = true;
							_doneOptPanel.Visible = true;
							if (autoRun)
							{
								try
								{
									InstallEngine.LaunchApp(_installedDir);
								}
								catch (Exception ex4)
								{
									MessageBox.Show(this, "启动失败：" + ex4.Message, "提示", MessageBoxButtons.OK, MessageBoxIcon.Exclamation);
								}
							}
						});
					}
				}
				catch (Exception ex2)
				{
					Exception ex3 = ex2;
					if (!base.IsDisposed)
					{
						BeginInvoke((Action)delegate
						{
							_animTimer.Stop();
							_installing = false;
							_progPanel.Visible = false;
							_btnInstall.Visible = true;
							_mainOptPanel.Visible = true;
							_chkAgree.Visible = true;
							_lblCustomToggle.Visible = true;
							if (_customOpen)
							{
								_customPanel.Visible = true;
								base.ClientSize = new Size(S(600), S(544));
							}
							MessageBox.Show(this, "安装出错：\n" + ex3.Message, "安装失败", MessageBoxButtons.OK, MessageBoxIcon.Hand);
						});
					}
				}
			});
		}

		protected override void OnFormClosing(FormClosingEventArgs e)
		{
			if (_installing)
			{
				e.Cancel = true;
				MessageBox.Show(this, "正在安装，请稍候...", "提示", MessageBoxButtons.OK, MessageBoxIcon.Asterisk);
			}
			base.OnFormClosing(e);
		}

		protected override void Dispose(bool disposing)
		{
			if (disposing)
			{
				if (_animTimer != null) { _animTimer.Dispose(); _animTimer = null; }
				if (_badgeImg != null) { _badgeImg.Dispose(); _badgeImg = null; }
				if (_heroImg != null) { _heroImg.Dispose(); _heroImg = null; }
			}
			base.Dispose(disposing);
		}
	}
}
