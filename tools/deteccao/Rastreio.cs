using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

// Mesmo Rastreio: acha regioes por cor ou movimento e segue cada uma ao longo dos quadros.
public static class MesmoRastreio
{
    class Box { public double X, Y, W, H, A; }
    class Track { public int Id, Slot = -1, Last; public double Vx, Vy; public SortedDictionary<int, Box> Pts = new SortedDictionary<int, Box>(); public Box[] Full; public int F0, F1; }
    class Edge { public int A, B; }

    static CultureInfo Inv = CultureInfo.InvariantCulture;

    // Quadro reduzido em BGR, com a transparencia composta sobre preto
    static byte[] Load(string path, int maxW, ref int w, ref int h)
    {
        using (Bitmap src = new Bitmap(path))
        {
            if (w == 0)
            {
                double s = Math.Min(1.0, (double)maxW / Math.Max(src.Width, src.Height));
                w = Math.Max(8, (int)Math.Round(src.Width * s)); h = Math.Max(8, (int)Math.Round(src.Height * s));
            }
            using (Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb))
            {
                using (Graphics g = Graphics.FromImage(bmp))
                {
                    g.Clear(Color.Black); g.InterpolationMode = InterpolationMode.HighQualityBilinear; g.PixelOffsetMode = PixelOffsetMode.Half;
                    g.DrawImage(src, new Rectangle(0, 0, w, h), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel);
                }
                BitmapData d = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
                byte[] raw = new byte[d.Stride * h]; Marshal.Copy(d.Scan0, raw, 0, raw.Length); bmp.UnlockBits(d);
                byte[] o = new byte[w * h * 3];
                for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = y * d.Stride + x * 4, j = (y * w + x) * 3; o[j] = raw[i]; o[j + 1] = raw[i + 1]; o[j + 2] = raw[i + 2]; }
                return o;
            }
        }
    }

    static byte[] Background(List<byte[]> fr)
    {
        int n = Math.Min(31, fr.Count), len = fr[0].Length; byte[] bg = new byte[len], v = new byte[n]; byte[][] s = new byte[n][];
        for (int k = 0; k < n; k++) s[k] = fr[n == 1 ? 0 : (int)((long)k * (fr.Count - 1) / (n - 1))];
        for (int i = 0; i < len; i++) { for (int k = 0; k < n; k++) v[k] = s[k][i]; Array.Sort(v); bg[i] = v[n / 2]; }
        return bg;
    }

    static bool[] Clean(bool[] m, int w, int h)
    {
        bool[] o = new bool[m.Length];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
        {
            int c = 0;
            for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int u = x + a, t = y + b; if (u >= 0 && t >= 0 && u < w && t < h && m[t * w + u]) c++; }
            o[y * w + x] = c >= 5;
        }
        return o;
    }

    static bool[] Dilate(bool[] m, int w, int h, int r)
    {
        bool[] a = new bool[m.Length], b = new bool[m.Length];
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (m[y * w + x]) for (int u = Math.Max(0, x - r); u <= Math.Min(w - 1, x + r); u++) a[y * w + u] = true;
        for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) if (a[y * w + x]) for (int t = Math.Max(0, y - r); t <= Math.Min(h - 1, y + r); t++) b[t * w + x] = true;
        return b;
    }

    static List<Box> Regions(bool[] m, int w, int h, int r, double minArea, double sx, double sy)
    {
        bool[] g = Dilate(m, w, h, r); List<Box> o = new List<Box>(); int[] st = new int[w * h];
        for (int i = 0; i < g.Length; i++)
        {
            if (!g[i]) continue;
            int n = 0, x0 = w, y0 = h, x1 = -1, y1 = -1, area = 0; st[n++] = i; g[i] = false;
            while (n > 0)
            {
                int p = st[--n], x = p % w, y = p / w;
                if (m[p]) { area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
                for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++)
                {
                    int u = x + a, t = y + b; if (u < 0 || t < 0 || u >= w || t >= h) continue;
                    int q = t * w + u; if (g[q]) { g[q] = false; st[n++] = q; }
                }
            }
            if (area == 0) continue;
            Box k = new Box(); k.W = (x1 - x0 + 1) * sx; k.H = (y1 - y0 + 1) * sy; k.X = x0 * sx + k.W / 2; k.Y = y0 * sy + k.H / 2; k.A = area * sx * sy;
            if (k.W * k.H >= minArea) o.Add(k);
        }
        o.Sort(delegate(Box a, Box b) { return b.A.CompareTo(a.A); });
        if (o.Count > 80) o.RemoveRange(80, o.Count - 80);
        return o;
    }

    static List<Track> Follow(List<List<Box>> det, double W, int hold)
    {
        List<Track> all = new List<Track>(), live = new List<Track>();
        for (int f = 0; f < det.Count; f++)
        {
            List<double[]> c = new List<double[]>();
            for (int i = 0; i < live.Count; i++)
            {
                Track t = live[i]; Box p = t.Pts[t.Last]; int dt = f - t.Last; double px = p.X + t.Vx * dt, py = p.Y + t.Vy * dt;
                for (int j = 0; j < det[f].Count; j++)
                {
                    Box b = det[f][j]; double e = Math.Sqrt((b.X - px) * (b.X - px) + (b.Y - py) * (b.Y - py));
                    double lim = Math.Max(W * 0.06, 0.6 * Math.Max(p.W, p.H));
                    if (e > lim) continue;
                    double size = Math.Abs(Math.Log((b.W * b.H + 1) / (p.W * p.H + 1)));
                    c.Add(new double[] { e / lim + 0.25 * size, i, j });
                }
            }
            c.Sort(delegate(double[] a, double[] b) { return a[0].CompareTo(b[0]); });
            HashSet<int> ut = new HashSet<int>(), ud = new HashSet<int>();
            foreach (double[] k in c)
            {
                int i = (int)k[1], j = (int)k[2]; if (ut.Contains(i) || ud.Contains(j)) continue; ut.Add(i); ud.Add(j);
                Track t = live[i]; Box p = t.Pts[t.Last], b = det[f][j]; int dt = f - t.Last;
                t.Vx = 0.6 * t.Vx + 0.4 * (b.X - p.X) / dt; t.Vy = 0.6 * t.Vy + 0.4 * (b.Y - p.Y) / dt; t.Pts[f] = b; t.Last = f;
            }
            for (int j = 0; j < det[f].Count; j++) if (!ud.Contains(j)) { Track t = new Track(); t.Pts[f] = det[f][j]; t.Last = f; live.Add(t); all.Add(t); }
            live.RemoveAll(delegate(Track t) { return f - t.Last > hold; });
        }
        return all;
    }

    static double Get(Box b, int k) { return k == 0 ? b.X : k == 1 ? b.Y : k == 2 ? b.W : k == 3 ? b.H : b.A; }
    static Box Make(double[] v) { Box b = new Box(); b.X = v[0]; b.Y = v[1]; b.W = Math.Max(1, v[2]); b.H = Math.Max(1, v[3]); b.A = Math.Max(0, v[4]); return b; }

    static Box Mix(Box a, Box b, double t)
    {
        double[] v = new double[5]; for (int k = 0; k < 5; k++) v[k] = Get(a, k) + (Get(b, k) - Get(a, k)) * t; return Make(v);
    }

    // Preenche falhas, suaviza com regressao linear local (sem atraso) e volta para todos os quadros da comp
    static void Finish(Track t, int step, double sigma, int total)
    {
        List<int> ks = new List<int>(t.Pts.Keys); int a = ks[0], n = ks[ks.Count - 1] - a + 1; Box[] s = new Box[n];
        for (int i = 0; i + 1 < ks.Count; i++) for (int f = ks[i]; f < ks[i + 1]; f++) s[f - a] = Mix(t.Pts[ks[i]], t.Pts[ks[i + 1]], (double)(f - ks[i]) / (ks[i + 1] - ks[i]));
        s[n - 1] = t.Pts[ks[ks.Count - 1]];
        if (sigma > 0.05 && n > 2)
        {
            Box[] o = new Box[n]; int R = (int)Math.Ceiling(sigma * 3);
            for (int i = 0; i < n; i++)
            {
                double[] v = new double[5];
                for (int k = 0; k < 5; k++)
                {
                    double w0 = 0, w1 = 0, w2 = 0, y0 = 0, y1 = 0;
                    for (int j = Math.Max(0, i - R); j <= Math.Min(n - 1, i + R); j++) { double d = j - i, w = Math.Exp(-d * d / (2 * sigma * sigma)), y = Get(s[j], k); w0 += w; w1 += w * d; w2 += w * d * d; y0 += w * y; y1 += w * d * y; }
                    double det = w0 * w2 - w1 * w1; v[k] = Math.Abs(det) < 1e-9 ? y0 / w0 : (y0 * w2 - y1 * w1) / det;
                }
                o[i] = Make(v);
            }
            s = o;
        }
        t.F0 = a * step; t.F1 = Math.Min(total - 1, (a + n - 1) * step + step - 1); t.Full = new Box[t.F1 - t.F0 + 1];
        for (int f = 0; f < t.Full.Length; f++) { int i = f / step; t.Full[f] = i + 1 < n ? Mix(s[i], s[i + 1], (double)(f % step) / step) : s[n - 1]; }
    }

    static string N(double v) { return v.ToString("0.##", Inv); }

    // p: 0 quadros salvos, 1 passo, 2 quadros da comp, 3 modo (0 cor, 1 movimento), 4-6 RGB, 7 sensibilidade, 8 lado minimo px,
    // 9 juntar, 10 maximo, 11 suavizacao, 12 vida minima (quadros), 13-14 comp, 15 lado maior da analise
    public static void Run(string dir, string pre, double[] p, string outp)
    {
        int cnt = (int)p[0], step = (int)p[1], total = (int)p[2]; bool move = p[3] == 1; double sens = p[7], W = p[13], H = p[14]; int max = (int)p[10];
        int w = 0, h = 0; List<List<Box>> det = new List<List<Box>>(); List<byte[]> fr = new List<byte[]>(); byte[] bg = null;
        for (int i = 0; i < cnt; i++) fr.Add(Load(Path.Combine(dir, pre + i.ToString("00000") + ".png"), (int)p[15], ref w, ref h));
        if (move) bg = Background(fr);
        double thr = move ? Math.Max(6, 70 - 0.8 * sens) : 12 + 1.6 * sens; int r = Math.Max(1, (int)Math.Round(p[9] / 100 * w * 0.05));
        foreach (byte[] f in fr)
        {
            bool[] m = new bool[w * h];
            for (int i = 0; i < m.Length; i++)
            {
                int j = i * 3;
                if (move) m[i] = Math.Max(Math.Abs(f[j] - bg[j]), Math.Max(Math.Abs(f[j + 1] - bg[j + 1]), Math.Abs(f[j + 2] - bg[j + 2]))) > thr;
                else { double b = f[j] - p[6], g = f[j + 1] - p[5], q = f[j + 2] - p[4]; m[i] = b * b + g * g + q * q <= thr * thr; }
            }
            det.Add(Regions(Clean(m, w, h), w, h, r, p[8] * p[8], W / w, H / h));
        }
        List<Track> tr = Follow(det, W, Math.Max(1, (int)Math.Round(6.0 / step)));
        tr.RemoveAll(delegate(Track t) { List<int> k = new List<int>(t.Pts.Keys); return k.Count * step < Math.Min(p[12], total); });
        foreach (Track t in tr) Finish(t, step, p[11] / 100 * 8 / step, total);
        // as regioes maiores e mais longas ficam com as vagas
        tr.Sort(delegate(Track a, Track b) { double x = 0, y = 0; foreach (Box k in a.Full) x += Math.Sqrt(k.W * k.H); foreach (Box k in b.Full) y += Math.Sqrt(k.W * k.H); return y.CompareTo(x); });
        List<List<Track>> slots = new List<List<Track>>(); int lost = 0;
        foreach (Track t in tr)
        {
            for (int s = 0; s < max && t.Slot < 0; s++)
            {
                if (s == slots.Count) slots.Add(new List<Track>());
                if (!slots[s].Exists(delegate(Track o) { return o.F0 <= t.F1 && t.F0 <= o.F1; })) { t.Slot = s; slots[s].Add(t); }
            }
            if (t.Slot < 0) lost++;
        }
        tr.RemoveAll(delegate(Track t) { return t.Slot < 0; });
        tr.Sort(delegate(Track a, Track b) { return a.F0 != b.F0 ? a.F0.CompareTo(b.F0) : a.Slot.CompareTo(b.Slot); });
        for (int i = 0; i < tr.Count; i++) tr[i].Id = i + 1;
        StringBuilder sb = new StringBuilder(); List<string> links = new List<string>(); int nl = Links(tr, total, links);
        sb.Append("OK " + slots.Count + " " + nl + " " + tr.Count + " " + lost + "\n");
        foreach (Track t in tr) { sb.Append("T " + t.Slot + " " + t.Id + " " + t.F0 + "\n"); foreach (Box b in t.Full) sb.Append(N(b.X) + " " + N(b.Y) + " " + N(b.W) + " " + N(b.H) + " " + N(b.A) + "\n"); }
        foreach (string l in links) sb.Append(l + "\n");
        sb.Append("FIM\n"); File.WriteAllText(outp, sb.ToString());
    }

    // Arvore minima entre as regioes visiveis; favorece as ligacoes do quadro anterior para nao piscar
    static int Links(List<Track> tr, int total, List<string> o)
    {
        List<Edge> cur = new List<Edge>(); List<string> last = new List<string>();
        for (int f = 0; f < total; f++)
        {
            List<Track> on = tr.FindAll(delegate(Track t) { return t.F0 <= f && f <= t.F1; }); List<Edge> mst = new List<Edge>();
            List<Track> inn = new List<Track>(), rest = new List<Track>(on);
            if (rest.Count > 0) { inn.Add(rest[0]); rest.RemoveAt(0); }
            while (rest.Count > 0)
            {
                double best = 1e18; Track ba = null, bb = null;
                foreach (Track a in inn) foreach (Track b in rest)
                {
                    Box p = a.Full[f - a.F0], q = b.Full[f - b.F0]; double d = Math.Sqrt((p.X - q.X) * (p.X - q.X) + (p.Y - q.Y) * (p.Y - q.Y));
                    if (Find(cur, a.Id, b.Id) >= 0) d *= 0.7;
                    if (d < best) { best = d; ba = a; bb = b; }
                }
                Edge e = new Edge(); e.A = Math.Min(ba.Id, bb.Id); e.B = Math.Max(ba.Id, bb.Id); mst.Add(e); inn.Add(bb); rest.Remove(bb);
            }
            for (int i = 0; i < cur.Count; i++) if (cur[i] != null && Find(mst, cur[i].A, cur[i].B) < 0) cur[i] = null;
            foreach (Edge e in mst) { if (Find(cur, e.A, e.B) >= 0) continue; int k = cur.IndexOf(null); if (k < 0) cur.Add(e); else cur[k] = e; }
            for (int i = 0; i < cur.Count; i++)
            {
                if (last.Count <= i) last.Add("0");
                string v = "0"; if (cur[i] != null) { int a = cur[i].A, b = cur[i].B; v = ((tr[a - 1].Slot + 1) * 100 + tr[b - 1].Slot + 1).ToString(); }
                if (v != last[i]) { o.Add("L " + i + " " + f + " " + v); last[i] = v; }
            }
        }
        return cur.Count;
    }

    static int Find(List<Edge> l, int a, int b) { if (a > b) { int t = a; a = b; b = t; } for (int i = 0; i < l.Count; i++) if (l[i] != null && l[i].A == a && l[i].B == b) return i; return -1; }
}
