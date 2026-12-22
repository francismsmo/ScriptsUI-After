using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

public static class LinhaCentral
{
    static int W, H;
    static float[] D;
    static bool[] K;
    static readonly int[] DX = { 0, 1, 0, -1, 1, 1, -1, -1 };
    static readonly int[] DY = { -1, 0, 1, 0, -1, 1, 1, -1 };

    class Edge { public List<int> P; public int A = -1, B = -1; public bool Dead; }
    class End { public int E, Side, Cut; public double Dx, Dy, Px, Py; public int Node; }
    struct V { public double X, Y; public V(double x, double y) { X = x; Y = y; } }
    class Stroke { public List<V[]> Bez = new List<V[]>(); public bool Closed; public double Width, Len; }

    // origem: 0 auto, 1 transparencia, 2 claro/escuro, 3 claro/escuro com fundo irregular
    public static string Run(string png, string saida, int origem, bool inverter, double sens,
                             double suav, double limpeza, double compW, double compH, int maxTracos)
    {
        float[] g = Load(png, ref origem, inverter, sens);
        bool[] B = Threshold(g, origem, sens);
        RemoveSmall(B, (int)Math.Max(6, 12 * limpeza));
        Distance(B);
        if (FillHoles(B, limpeza)) Distance(B);
        Thin(B);
        List<Stroke> s = Trace(suav, limpeza);
        s.Sort(delegate(Stroke a, Stroke b) { return b.Len.CompareTo(a.Len); });
        int total = s.Count;
        if (s.Count > maxTracos) s.RemoveRange(maxTracos, s.Count - maxTracos);
        double kx = compW / W, ky = compH / H;
        StringBuilder o = new StringBuilder();
        CultureInfo c = CultureInfo.InvariantCulture;
        o.Append("OK ").Append(total).Append(' ').Append(origem).Append('\n');
        foreach (Stroke t in s)
        {
            int n = t.Bez.Count;
            o.Append("T ").Append((t.Width * (kx + ky) / 2).ToString("0.##", c)).Append(' ').Append(t.Closed ? 1 : 0)
             .Append(' ').Append((t.Len * (kx + ky) / 2).ToString("0.##", c)).Append('\n');
            int m = t.Closed ? n : n + 1;
            for (int i = 0; i < m; i++)
            {
                V p, a, b;
                if (i < n) { p = t.Bez[i][0]; b = t.Bez[i][1]; } else { p = t.Bez[n - 1][3]; b = p; }
                if (i > 0) a = t.Bez[i - 1][2]; else a = t.Closed ? t.Bez[n - 1][2] : p;
                double[] q = { p.X * kx, p.Y * ky, (a.X - p.X) * kx, (a.Y - p.Y) * ky, (b.X - p.X) * kx, (b.Y - p.Y) * ky };
                for (int j = 0; j < 6; j++) { if (j > 0) o.Append(' '); o.Append(q[j].ToString("0.##", c)); }
                o.Append('\n');
            }
        }
        o.Append("FIM\n");
        File.WriteAllText(saida, o.ToString(), new ASCIIEncoding());
        return total.ToString();
    }

    static float[] Load(string png, ref int origem, bool inverter, double sens)
    {
        byte[] px;
        using (Bitmap src = new Bitmap(png))
        using (Bitmap bmp = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb))
        {
            using (Graphics gr = Graphics.FromImage(bmp))
            {
                gr.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy;
                gr.DrawImage(src, new Rectangle(0, 0, src.Width, src.Height), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel);
            }
            W = bmp.Width; H = bmp.Height;
            BitmapData d = bmp.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            px = new byte[W * H * 4];
            for (int y = 0; y < H; y++) Marshal.Copy(new IntPtr(d.Scan0.ToInt64() + (long)y * d.Stride), px, y * W * 4, W * 4);
            bmp.UnlockBits(d);
        }
        int N = W * H, op = 0, x0 = W, x1 = -1, y0 = H, y1 = -1;
        for (int i = 0; i < N; i++) if (px[i * 4 + 3] > 127)
        {
            op++; int x = i % W, y = i / W;
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (op == 0) throw new Exception("VAZIO");
        if (origem == 0) origem = op > 0.9 * (x1 - x0 + 1.0) * (y1 - y0 + 1.0) && op > 0.02 * N ? 2 : 1;
        float[] g = new float[N];
        if (origem == 1)
        {
            for (int i = 0; i < N; i++) g[i] = px[i * 4 + 3];
            return g;
        }
        // claro/escuro: o fundo e a cor mais comum; linha = o que difere dele
        int[] h = new int[256];
        for (int i = 0; i < N; i++)
        {
            g[i] = 0.114f * px[i * 4] + 0.587f * px[i * 4 + 1] + 0.299f * px[i * 4 + 2];
            if (px[i * 4 + 3] > 127) h[(int)g[i]]++;
        }
        int t = Otsu(h); long dark = 0, all = 0;
        for (int i = 0; i < 256; i++) { all += h[i]; if (i <= t) dark += h[i]; }
        bool darkLines = dark < all - dark;
        if (inverter) darkLines = !darkLines;
        for (int i = 0; i < N; i++)
        {
            if (px[i * 4 + 3] <= 127) g[i] = -1;
            else if (darkLines) g[i] = 255 - g[i];
        }
        if (origem == 3) Flatten(g);
        for (int i = 0; i < N; i++) if (g[i] < 0) g[i] = 0;
        return Blur(g, 0.8);
    }

    static void Flatten(float[] g)
    {
        int R = Math.Max(12, Math.Min(W, H) / 16), w1 = W + 1;
        double[] s = new double[w1 * (H + 1)]; int[] n = new int[w1 * (H + 1)];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
        {
            float v = g[y * W + x]; int q = (y + 1) * w1 + x + 1;
            s[q] = s[q - 1] + s[q - w1] - s[q - w1 - 1] + (v >= 0 ? v : 0);
            n[q] = n[q - 1] + n[q - w1] - n[q - w1 - 1] + (v >= 0 ? 1 : 0);
        }
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
        {
            int i = y * W + x; if (g[i] < 0) continue;
            int a = Math.Max(0, x - R), b = Math.Min(W, x + R + 1), c = Math.Max(0, y - R), d = Math.Min(H, y + R + 1);
            double m = (s[d * w1 + b] - s[c * w1 + b] - s[d * w1 + a] + s[c * w1 + a]) /
                       Math.Max(1, n[d * w1 + b] - n[c * w1 + b] - n[d * w1 + a] + n[c * w1 + a]);
            g[i] = (float)Math.Max(0, Math.Min(255, g[i] - m));
        }
    }

    static float[] Blur(float[] g, double sg)
    {
        int r = (int)Math.Ceiling(sg * 3); double[] k = new double[2 * r + 1]; double t = 0;
        for (int i = -r; i <= r; i++) t += k[i + r] = Math.Exp(-i * i / (2 * sg * sg));
        float[] a = new float[g.Length], b = new float[g.Length];
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
        { double v = 0; for (int i = -r; i <= r; i++) v += k[i + r] * g[y * W + Math.Max(0, Math.Min(W - 1, x + i))]; a[y * W + x] = (float)(v / t); }
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++)
        { double v = 0; for (int i = -r; i <= r; i++) v += k[i + r] * a[Math.Max(0, Math.Min(H - 1, y + i)) * W + x]; b[y * W + x] = (float)(v / t); }
        return b;
    }

    static int Otsu(int[] h)
    {
        double n = 0, sum = 0, nb = 0, sb = 0, best = -1; int t0 = 127, t1 = 127;
        for (int i = 0; i < 256; i++) { n += h[i]; sum += (double)i * h[i]; }
        for (int i = 0; i < 255; i++)
        {
            nb += h[i]; sb += (double)i * h[i];
            if (nb == 0 || nb == n) continue;
            double d = sb / nb - (sum - sb) / (n - nb), v = nb * (n - nb) * d * d;
            if (v > best * 1.0000001) { best = v; t0 = t1 = i; } else if (v >= best * 0.9999999) t1 = i;
        }
        return (t0 + t1) / 2;
    }

    static bool[] Threshold(float[] g, int origem, double sens)
    {
        double th = 127;
        if (origem != 1)
        {
            int[] h = new int[256];
            for (int i = 0; i < g.Length; i++) h[Math.Max(0, Math.Min(255, (int)g[i]))]++;
            th = Otsu(h);
        }
        // sensibilidade 50 = automatico; maior pega linhas mais fracas
        th = sens >= 50 ? th * (1 - (sens - 50) / 50 * 0.85) : th + (250 - th) * (50 - sens) / 50 * 0.85;
        bool[] B = new bool[g.Length];
        for (int y = 1; y < H - 1; y++) for (int x = 1; x < W - 1; x++) B[y * W + x] = g[y * W + x] > th;
        return B;
    }

    static void RemoveSmall(bool[] B, int min)
    {
        bool[] seen = new bool[B.Length]; List<int> q = new List<int>();
        for (int i = 0; i < B.Length; i++)
        {
            if (!B[i] || seen[i]) continue;
            q.Clear(); q.Add(i); seen[i] = true;
            for (int j = 0; j < q.Count; j++) for (int k = 0; k < 8; k++)
            { int n = q[j] + DX[k] + DY[k] * W; if (B[n] && !seen[n]) { seen[n] = true; q.Add(n); } }
            if (q.Count < min) foreach (int p in q) B[p] = false;
        }
    }

    // fecha furinhos bem menores que o traco (ruido, ou a fresta entre linhas emboladas)
    static bool FillHoles(bool[] B, double limpeza)
    {
        int[] h = new int[4096]; int n = 0;
        for (int i = W; i < B.Length - W; i++) if (B[i] && D[i] >= D[i - 1] && D[i] >= D[i + 1] && D[i] >= D[i - W] && D[i] >= D[i + W]) { h[Math.Min(4095, (int)(D[i] * 4))]++; n++; }
        if (n == 0) return false;
        int c = 0, k = 0; while ((c += h[k]) * 2 < n) k++;
        double w = k / 2.0, max = Math.Max(4, 0.08 * w * w * limpeza); bool any = false;
        bool[] seen = new bool[B.Length]; List<int> q = new List<int>();
        for (int i = 0; i < B.Length; i++)
        {
            if (B[i] || seen[i]) continue;
            q.Clear(); q.Add(i); seen[i] = true; bool edge = false;
            for (int j = 0; j < q.Count; j++)
            {
                int x = q[j] % W, y = q[j] / W; if (x == 0 || y == 0 || x == W - 1 || y == H - 1) { edge = true; }
                for (int d = 0; d < 4; d++)
                {
                    int a = x + DX[d], b = y + DY[d]; if (a < 0 || b < 0 || a >= W || b >= H) continue;
                    int p = b * W + a; if (!B[p] && !seen[p]) { seen[p] = true; q.Add(p); }
                }
            }
            if (!edge && q.Count <= max) { foreach (int p in q) B[p] = true; any = true; }
        }
        return any;
    }

    // distancia euclidiana exata ao fundo (Felzenszwalb)
    static void Distance(bool[] B)
    {
        double INF = 1e12; double[] f = new double[W * H];
        int M = Math.Max(W, H); double[] a = new double[M], r = new double[M], z = new double[M + 1]; int[] v = new int[M];
        for (int i = 0; i < f.Length; i++) f[i] = B[i] ? INF : 0;
        for (int x = 0; x < W; x++) { for (int y = 0; y < H; y++) a[y] = f[y * W + x]; DT(a, r, v, z, H); for (int y = 0; y < H; y++) f[y * W + x] = r[y]; }
        D = new float[W * H];
        for (int y = 0; y < H; y++) { for (int x = 0; x < W; x++) a[x] = f[y * W + x]; DT(a, r, v, z, W); for (int x = 0; x < W; x++) D[y * W + x] = (float)Math.Sqrt(r[x]); }
    }

    static void DT(double[] f, double[] d, int[] v, double[] z, int n)
    {
        int k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
        for (int q = 1; q < n; q++)
        {
            double s = ((f[q] + (double)q * q) - (f[v[k]] + (double)v[k] * v[k])) / (2.0 * q - 2 * v[k]);
            while (s <= z[k]) { k--; s = ((f[q] + (double)q * q) - (f[v[k]] + (double)v[k] * v[k])) / (2.0 * q - 2 * v[k]); }
            k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
        }
        k = 0;
        for (int q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (double)(q - v[k]) * (q - v[k]) + f[v[k]]; }
    }

    // afinamento de Zhang-Suen, so sobre os pixels ainda vivos
    static void Thin(bool[] B)
    {
        K = (bool[])B.Clone();
        List<int> live = new List<int>(); for (int i = 0; i < K.Length; i++) if (K[i]) live.Add(i);
        List<int> kill = new List<int>(); bool ch = true;
        while (ch)
        {
            ch = false;
            for (int s = 0; s < 2; s++)
            {
                kill.Clear();
                foreach (int p in live)
                {
                    bool n = K[p - W], ne = K[p - W + 1], e = K[p + 1], se = K[p + W + 1], so = K[p + W], sw = K[p + W - 1], w = K[p - 1], nw = K[p - W - 1];
                    int c = (n ? 1 : 0) + (ne ? 1 : 0) + (e ? 1 : 0) + (se ? 1 : 0) + (so ? 1 : 0) + (sw ? 1 : 0) + (w ? 1 : 0) + (nw ? 1 : 0);
                    if (c < 2 || c > 6) continue;
                    int t = (!n && ne ? 1 : 0) + (!ne && e ? 1 : 0) + (!e && se ? 1 : 0) + (!se && so ? 1 : 0) + (!so && sw ? 1 : 0) + (!sw && w ? 1 : 0) + (!w && nw ? 1 : 0) + (!nw && n ? 1 : 0);
                    if (t != 1) continue;
                    if (s == 0 ? (n && e && so) || (e && so && w) : (n && e && w) || (n && so && w)) continue;
                    kill.Add(p);
                }
                if (kill.Count > 0)
                {
                    ch = true; foreach (int p in kill) K[p] = false;
                    live.RemoveAll(delegate(int p) { return !K[p]; });
                }
            }
        }
    }

    static List<int> Nb(int p)
    {
        List<int> r = new List<int>(8);
        for (int k = 0; k < 8; k++)
        {
            int q = p + DX[k] + DY[k] * W; if (!K[q]) continue;
            if (k > 3 && (K[p + DX[k]] || K[p + DY[k] * W])) continue;
            r.Add(q);
        }
        return r;
    }

    static int Find(int[] u, int i) { while (u[i] != i) { u[i] = u[u[i]]; i = u[i]; } return i; }
    static double Dist(int a, int b) { double x = a % W - b % W, y = a / W - b / W; return Math.Sqrt(x * x + y * y); }

    static List<int> Walk(int s, int q, Dictionary<int, int> J)
    {
        List<int> path = new List<int>(); path.Add(s); path.Add(q);
        while (true)
        {
            int c = path[path.Count - 1], prev = path[path.Count - 2], nx = -1;
            if (J.ContainsKey(c) || c == s) break;
            foreach (int r in Nb(c)) if (r != prev) { nx = r; break; }
            if (nx < 0) break;
            path.Add(nx);
        }
        return path;
    }

    static List<Stroke> Trace(double suav, double limpeza)
    {
        // 1. pixels de cruzamento, fundidos quando estao dentro da mesma "bolha" do traco
        List<int> px = new List<int>(), jl = new List<int>(); Dictionary<int, int> J = new Dictionary<int, int>();
        for (int i = 0; i < K.Length; i++) if (K[i]) { px.Add(i); if (Nb(i).Count > 2) { J[i] = jl.Count; jl.Add(i); } }
        int[] u = new int[jl.Count]; for (int i = 0; i < u.Length; i++) u[i] = i;
        for (int i = 0; i < u.Length; i++) for (int j = i - 1; j >= 0; j--)
        {
            double lim = 1.25 * Math.Max(D[jl[i]], D[jl[j]]);
            if (Math.Abs(jl[i] / W - jl[j] / W) > 1.25 * 4096) break;
            if (Dist(jl[i], jl[j]) <= Math.Max(1.5, lim)) u[Find(u, i)] = Find(u, j);
        }
        // 2. trechos entre cruzamentos
        List<Edge> E = new List<Edge>(); HashSet<long> seen = new HashSet<long>(); HashSet<int> used = new HashSet<int>(); long N = K.Length;
        foreach (int s in px)
        {
            List<int> nb = Nb(s); if (nb.Count != 1 && !J.ContainsKey(s)) continue;
            foreach (int q in nb)
            {
                if (seen.Contains(s * N + q)) continue;
                List<int> p = Walk(s, q, J); seen.Add(s * N + q); seen.Add(p[p.Count - 1] * N + p[p.Count - 2]);
                Edge e = new Edge(); e.P = p; int k;
                if (J.TryGetValue(p[0], out k)) e.A = Find(u, k);
                if (J.TryGetValue(p[p.Count - 1], out k)) e.B = Find(u, k);
                E.Add(e); foreach (int z in p) used.Add(z);
            }
        }
        foreach (int s in px)
        {
            if (used.Contains(s)) continue;
            used.Add(s); List<int> nb = Nb(s); if (nb.Count == 0) { E.Add(Single(s)); continue; }
            Edge e = new Edge(); e.P = Walk(s, nb[0], J); foreach (int z in e.P) used.Add(z); E.Add(e);
        }
        // 3. limpa pedacos internos ao cruzamento e pontas soltas (a mais curta primeiro)
        Dictionary<int, int> deg = new Dictionary<int, int>();
        foreach (Edge e in E)
        {
            if (e.A >= 0 && e.A == e.B && e.P.Count < 4 * D[e.P[0]]) { e.Dead = true; continue; }
            if (e.A >= 0) Inc(deg, e.A, 1); if (e.B >= 0) Inc(deg, e.B, 1);
        }
        List<Edge> so = new List<Edge>(E); so.Sort(delegate(Edge a, Edge b) { return a.P.Count.CompareTo(b.P.Count); });
        foreach (Edge e in so)
        {
            if (e.Dead || (e.A < 0) == (e.B < 0)) continue;
            int nd = e.A >= 0 ? e.A : e.B, j = e.A >= 0 ? e.P[0] : e.P[e.P.Count - 1];
            double dn = Math.Max(1.5, D[j]); int c5 = e.P[e.P.Count / 2], c8 = e.P[(e.A >= 0 ? 8 : 2) * (e.P.Count - 1) / 10];
            // bico de quina: afina ate sumir, ao contrario de um traco de verdade
            bool bico = D[c5] < 0.75 * dn && D[c8] < 0.65 * D[c5] && e.P.Count < 6 * limpeza * dn;
            if (deg[nd] >= 3 && (bico || e.P.Count < 1 + 1.6 * limpeza * dn)) { e.Dead = true; Inc(deg, nd, -1); }
        }
        E.RemoveAll(delegate(Edge e) { return e.Dead; });
        // 4. direcao de cada ponta, medida fora da bolha
        List<End[]> ends = new List<End[]>(); Dictionary<int, List<End>> at = new Dictionary<int, List<End>>();
        for (int i = 0; i < E.Count; i++)
        {
            ends.Add(new End[2]);
            for (int side = 0; side < 2; side++)
            {
                int nd = side == 0 ? E[i].A : E[i].B; if (nd < 0) continue;
                List<int> p = E[i].P; int n = p.Count; double r = Math.Max(D[side == 0 ? p[0] : p[n - 1]], 2);
                int k0 = Math.Min((int)(1.5 * r), n / 3), k1 = Math.Min(k0 + (int)(3 * r) + 4, n - 1);
                int a = side == 0 ? p[k0] : p[n - 1 - k0], b = side == 0 ? p[k1] : p[n - 1 - k1];
                End e = new End(); e.E = i; e.Side = side; e.Cut = k0; e.Node = nd; e.Px = a % W; e.Py = a / W;
                double dx = b % W - a % W, dy = b / W - a / W, l = Math.Sqrt(dx * dx + dy * dy) + 1e-9; e.Dx = dx / l; e.Dy = dy / l;
                ends[i][side] = e; List<End> li; if (!at.TryGetValue(nd, out li)) at[nd] = li = new List<End>(); li.Add(e);
            }
        }
        Dictionary<End, End> link = new Dictionary<End, End>(); bool[] shared = new bool[E.Count];
        // 5. cruzamento raso: duas linhas que dividem um trecho comum entre dois encontros de 3 pontas
        for (int i = 0; i < E.Count; i++)
        {
            if (E[i].A < 0 || E[i].B < 0 || E[i].A == E[i].B) continue;
            List<End> l = at[E[i].A], m = at[E[i].B]; if (l.Count != 3 || m.Count != 3) continue;
            List<End> x = l.FindAll(delegate(End e) { return e.E != i; }), y = m.FindAll(delegate(End e) { return e.E != i; });
            if (x.Count != 2 || y.Count != 2) continue;
            double r = Math.Max(2, D[E[i].P[E[i].P.Count / 2]]); if (E[i].P.Count > 14 * r) continue;
            if (link.ContainsKey(x[0]) || link.ContainsKey(x[1]) || link.ContainsKey(y[0]) || link.ContainsKey(y[1])) continue;
            double s1 = Math.Min(Line(x[0], y[0]), Line(x[1], y[1])), s2 = Math.Min(Line(x[0], y[1]), Line(x[1], y[0]));
            if (Math.Max(s1, s2) < 0.93) continue;
            shared[i] = true; int o = s1 >= s2 ? 0 : 1;
            link[x[0]] = y[o]; link[y[o]] = x[0]; link[x[1]] = y[1 - o]; link[y[1 - o]] = x[1];
        }
        // 6. nos outros, junta as pontas que seguem mais retas
        foreach (List<End> l in at.Values)
        {
            List<End> f = l.FindAll(delegate(End e) { return !link.ContainsKey(e) && !shared[e.E]; });
            while (f.Count > 1)
            {
                double best = 9; int bi = 0, bj = 0;
                for (int i = 0; i < f.Count; i++) for (int j = 0; j < i; j++) { double d = f[i].Dx * f[j].Dx + f[i].Dy * f[j].Dy; if (d < best) { best = d; bi = i; bj = j; } }
                if (best > -0.75 && l.Count != 2) break;
                link[f[bi]] = f[bj]; link[f[bj]] = f[bi]; f.RemoveAt(bi); f.RemoveAt(bj);
            }
        }
        // 7. percorre as cadeias
        List<Stroke> res = new List<Stroke>(); bool[] done = new bool[E.Count];
        for (int pass = 0; pass < 2; pass++) for (int i = 0; i < E.Count; i++) for (int side = 0; side < 2; side++)
        {
            if (done[i] || shared[i]) continue;
            if (pass == 0 && ends[i][side] != null && link.ContainsKey(ends[i][side])) continue;
            List<V> pts = new List<V>(); List<double> ws = new List<double>(); int e = i, sd = side; bool closed = false;
            while (true)
            {
                if (done[e]) { closed = true; break; }
                done[e] = true; List<int> p = E[e].P; End a = ends[e][sd], b = ends[e][1 - sd];
                int c0 = a != null && link.ContainsKey(a) ? a.Cut : 0, c1 = b != null && link.ContainsKey(b) ? b.Cut : 0;
                for (int k = c0; k < p.Count - c1; k++) { int q = sd == 0 ? p[k] : p[p.Count - 1 - k]; pts.Add(new V(q % W + 0.5, q / W + 0.5)); ws.Add(D[q]); }
                End nx; if (b == null || !link.TryGetValue(b, out nx)) { if (E[e].A < 0 && E[e].B < 0 && p[0] == p[p.Count - 1]) closed = true; break; }
                e = nx.E; sd = nx.Side;
            }
            Stroke st = Fit(pts, ws, closed, suav);
            // mancha compacta e isolada (pingo do i): vira um traco minimo, que a ponta redonda preenche
            if (E[i].A < 0 && E[i].B < 0 && (st == null || st.Len < 0.6 * st.Width)) st = Dot(pts, ws);
            if (st != null) res.Add(st);
        }
        return res;
    }

    static Edge Single(int s) { Edge e = new Edge(); e.P = new List<int>(); e.P.Add(s); return e; }

    static Stroke Dot(List<V> p, List<double> ws)
    {
        double x = 0, y = 0, w = 0; foreach (V v in p) { x += v.X; y += v.Y; } foreach (double d in ws) w = Math.Max(w, d);
        x /= p.Count; y /= p.Count; V a = new V(x - 0.5, y), b = new V(x + 0.5, y);
        Stroke s = new Stroke(); s.Width = Math.Max(1, 2 * w - 0.5); s.Len = 1; s.Bez.Add(new V[] { a, a, b, b }); return s;
    }

    static void Inc(Dictionary<int, int> d, int k, int v) { int o; d.TryGetValue(k, out o); d[k] = o + v; }

    static double Line(End a, End b)
    {
        double x = b.Px - a.Px, y = b.Py - a.Py, l = Math.Sqrt(x * x + y * y) + 1e-9; x /= l; y /= l;
        return Math.Min(-(a.Dx * x + a.Dy * y), b.Dx * x + b.Dy * y);
    }

    static Stroke Fit(List<V> p, List<double> ws, bool closed, double suav)
    {
        if (p.Count < 2) return null;
        ws.Sort(); double r = ws[ws.Count / 2];
        if (closed) p.Add(p[0]);
        List<V> q = Resample(p); int n = q.Count; if (n < 4) return null;
        double len = n - 1; if (closed && len < 12) closed = false;
        // quinas: mudanca brusca de direcao
        int k = (int)Math.Max(5, Math.Min(1.3 * r + 3, n / 4.0)); double[] an = new double[n];
        List<V> sm = Smooth(q, 1.5, closed, 0, n - 1);
        for (int i = 0; i < n; i++)
        {
            int a = i - k, b = i + k;
            if (closed) { a = (a + n - 1) % (n - 1); b = b % (n - 1); } else if (a < 0 || b >= n) continue;
            double x1 = sm[i].X - sm[a].X, y1 = sm[i].Y - sm[a].Y, x2 = sm[b].X - sm[i].X, y2 = sm[b].Y - sm[i].Y;
            an[i] = Math.Abs(Math.Atan2(x1 * y2 - y1 * x2, x1 * x2 + y1 * y2));
        }
        List<int> co = new List<int>();
        for (int i = 0; i < n - (closed ? 1 : 0); i++)
        {
            if (an[i] < 0.95) continue; bool mx = true;
            for (int j = -k; j <= k && mx; j++)
            {
                int t = i + j; if (closed) t = (t + n - 1) % (n - 1); else if (t < 0 || t >= n) continue;
                if (an[t] > an[i] || (an[t] == an[i] && t < i)) mx = false;
            }
            if (mx) co.Add(i);
        }
        if (closed && co.Count > 0)
        {   // comeca o laco em uma quina
            List<V> z = new List<V>(); int c = co[0]; for (int i = 0; i < n; i++) z.Add(q[(c + i) % (n - 1)]);
            q = z; for (int i = 0; i < co.Count; i++) co[i] -= c; co.RemoveAt(0);
        }
        Stroke s = new Stroke(); s.Closed = closed; s.Width = Math.Max(1, 2 * r - 0.5); s.Len = len;
        double sg = 1 + suav * 0.09, tol = 0.6 + suav * 0.028;
        bool startCorner = closed && an.Length > 0 && !IsSmoothLoop(an);
        if (closed && !startCorner)
        {
            List<V> z = Smooth(q, sg, true, 0, n - 1); V t = Unit(z[1].X - z[n - 2].X, z[1].Y - z[n - 2].Y);
            FitCubic(z, 0, n - 1, t, new V(-t.X, -t.Y), tol, s.Bez, 0);
        }
        else
        {
            co.Insert(0, 0); co.Add(n - 1);
            for (int i = 0; i + 1 < co.Count; i++)
            {
                int a = co[i], b = co[i + 1]; if (b - a < 2) continue;
                List<V> z = Smooth(q, Math.Min(sg, (b - a) / 6.0 + 0.5), false, a, b); int m = z.Count, h = Math.Max(1, Math.Min(4, (m - 1) / 3));
                FitCubic(z, 0, m - 1, Unit(z[h].X - z[0].X, z[h].Y - z[0].Y), Unit(z[m - 1 - h].X - z[m - 1].X, z[m - 1 - h].Y - z[m - 1].Y), tol, s.Bez, 0);
            }
        }
        return s.Bez.Count > 0 ? s : null;
    }

    static bool IsSmoothLoop(double[] an) { foreach (double a in an) if (a >= 0.95) return false; return true; }
    static V Unit(double x, double y) { double l = Math.Sqrt(x * x + y * y); return l < 1e-9 ? new V(1, 0) : new V(x / l, y / l); }

    static List<V> Resample(List<V> p)
    {
        List<V> o = new List<V>(); double L = 0; double[] s = new double[p.Count];
        for (int i = 1; i < p.Count; i++) { double x = p[i].X - p[i - 1].X, y = p[i].Y - p[i - 1].Y; L += Math.Sqrt(x * x + y * y); s[i] = L; }
        int n = (int)Math.Max(1, Math.Round(L)), j = 0;
        for (int i = 0; i <= n; i++)
        {
            double t = L * i / n; while (j < p.Count - 2 && s[j + 1] < t) j++;
            double d = s[j + 1] - s[j], f = d > 1e-9 ? Math.Min(1, (t - s[j]) / d) : 0;
            o.Add(new V(p[j].X + (p[j + 1].X - p[j].X) * f, p[j].Y + (p[j + 1].Y - p[j].Y) * f));
        }
        return o;
    }

    // gaussiana; aberto usa reflexao em torno da ponta, para nao encolher o traco
    static List<V> Smooth(List<V> p, double sg, bool loop, int a, int b)
    {
        List<V> o = new List<V>(); int r = (int)Math.Ceiling(sg * 3), n = b - a;
        for (int i = 0; i <= n; i++)
        {
            double x = 0, y = 0, w = 0;
            for (int j = -r; j <= r; j++)
            {
                double g = Math.Exp(-j * j / (2 * sg * sg)); int t = i + j; V v;
                if (loop) v = p[a + ((t % n) + n) % n];
                else if (t < 0) { V m = p[a + Math.Min(n, -t)]; v = new V(2 * p[a].X - m.X, 2 * p[a].Y - m.Y); }
                else if (t > n) { V m = p[b - Math.Min(n, t - n)]; v = new V(2 * p[b].X - m.X, 2 * p[b].Y - m.Y); }
                else v = p[a + t];
                x += g * v.X; y += g * v.Y; w += g;
            }
            o.Add(new V(x / w, y / w));
        }
        return o;
    }

    // ajuste de bezier por minimos quadrados (metodo publicado por Schneider, 1990)
    static void FitCubic(List<V> d, int a, int b, V t1, V t2, double tol, List<V[]> o, int depth)
    {
        int n = b - a + 1; double L = Math.Sqrt(Sq(d[a], d[b]));
        if (n <= 3) { double h = L / 3; o.Add(new V[] { d[a], new V(d[a].X + t1.X * h, d[a].Y + t1.Y * h), new V(d[b].X + t2.X * h, d[b].Y + t2.Y * h), d[b] }); return; }
        double[] u = new double[n]; for (int i = 1; i < n; i++) u[i] = u[i - 1] + Math.Sqrt(Sq(d[a + i], d[a + i - 1])); for (int i = 1; i < n; i++) u[i] /= u[n - 1];
        V[] z = null; int sp = 0; double er = 0;
        for (int it = 0; it < 6; it++)
        {
            z = Gen(d, a, b, u, t1, t2); er = 0; sp = (a + b) / 2;
            for (int i = 1; i < n - 1; i++) { double e = Sq(At(z, u[i]), d[a + i]); if (e > er) { er = e; sp = a + i; } }
            if (er <= tol * tol) { o.Add(z); return; }
            if (er > tol * tol * 40) break;
            for (int i = 1; i < n - 1; i++)
            {
                double t = u[i], m = 1 - t; V q = At(z, t);
                double x1 = 3 * (m * m * (z[1].X - z[0].X) + 2 * m * t * (z[2].X - z[1].X) + t * t * (z[3].X - z[2].X)), y1 = 3 * (m * m * (z[1].Y - z[0].Y) + 2 * m * t * (z[2].Y - z[1].Y) + t * t * (z[3].Y - z[2].Y));
                double x2 = 6 * (m * (z[2].X - 2 * z[1].X + z[0].X) + t * (z[3].X - 2 * z[2].X + z[1].X)), y2 = 6 * (m * (z[2].Y - 2 * z[1].Y + z[0].Y) + t * (z[3].Y - 2 * z[2].Y + z[1].Y));
                double ex = q.X - d[a + i].X, ey = q.Y - d[a + i].Y, den = x1 * x1 + y1 * y1 + ex * x2 + ey * y2;
                if (Math.Abs(den) > 1e-9) u[i] = Math.Max(0, Math.Min(1, t - (ex * x1 + ey * y1) / den));
            }
        }
        sp = Math.Max(a + 1, Math.Min(b - 1, sp)); int w = Math.Min(3, Math.Min(sp - a, b - sp));
        V c = Unit(d[sp - w].X - d[sp + w].X, d[sp - w].Y - d[sp + w].Y);
        FitCubic(d, a, sp, t1, c, tol, o, depth + 1); FitCubic(d, sp, b, new V(-c.X, -c.Y), t2, tol, o, depth + 1);
    }

    static double Sq(V a, V b) { return (a.X - b.X) * (a.X - b.X) + (a.Y - b.Y) * (a.Y - b.Y); }
    static V At(V[] z, double t)
    {
        double m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
        return new V(a * z[0].X + b * z[1].X + c * z[2].X + d * z[3].X, a * z[0].Y + b * z[1].Y + c * z[2].Y + d * z[3].Y);
    }

    static V[] Gen(List<V> d, int a, int b, double[] u, V t1, V t2)
    {
        double c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0; V p = d[a], q = d[b];
        for (int i = 0; i < u.Length; i++)
        {
            double t = u[i], m = 1 - t, b0 = m * m * m, b1 = 3 * m * m * t, b2 = 3 * m * t * t, b3 = t * t * t;
            double ax = t1.X * b1, ay = t1.Y * b1, bx = t2.X * b2, by = t2.Y * b2;
            c00 += ax * ax + ay * ay; c01 += ax * bx + ay * by; c11 += bx * bx + by * by;
            double ex = d[a + i].X - (p.X * (b0 + b1) + q.X * (b2 + b3)), ey = d[a + i].Y - (p.Y * (b0 + b1) + q.Y * (b2 + b3));
            x0 += ax * ex + ay * ey; x1 += bx * ex + by * ey;
        }
        double det = c00 * c11 - c01 * c01, L = Math.Sqrt(Sq(p, q)), l1 = 0, l2 = 0;
        if (Math.Abs(det) > 1e-9) { l1 = (x0 * c11 - x1 * c01) / det; l2 = (c00 * x1 - c01 * x0) / det; }
        double max = 3 * u.Length; 
        if (l1 < 1e-3 * L || l2 < 1e-3 * L || l1 > max || l2 > max) l1 = l2 = Math.Max(L / 3, 0.1);
        return new V[] { p, new V(p.X + t1.X * l1, p.Y + t1.Y * l1), new V(q.X + t2.X * l2, q.Y + t2.Y * l2), q };
    }
}
