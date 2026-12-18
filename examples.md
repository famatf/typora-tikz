These codes are here for testing TikZ rendering.

* circle on a cartesian coordinate

```tikz
\begin{tikzpicture}
    \draw[gray!30, step=0.5] (-2,-2) grid (2,2);
    \draw[->] (-2.2,0) -- (2.2,0) node[right] {$x$};
    \draw[->] (0,-2.2) -- (0,2.2) node[above] {$y$};
    \draw[blue, thick] (0,0) circle (1.5);
    \draw[red, thick] (0,0) -- (45:1.5);
    \draw (0.5,0) arc (0:45:0.5);
    \node at (22.5:0.75) {$\theta$};
    \fill (45:1.5) circle (2pt);
\end{tikzpicture}
```

* $\sin x$ and $\cos x$ curves

```tikz
\begin{tikzpicture}[xscale=1.2,yscale=1.5]
    \draw[->] (-3.5,0) -- (3.5,0) node[right] {$x$};
    \draw[->] (0,-1.2) -- (0,1.2) node[above] {$y$};

    \draw[blue,thick,domain=-3.14:3.14,samples=150]
        plot (\x,{sin(\x r)});

    \draw[red,thick,dashed,domain=-3.14:3.14,samples=150]
        plot (\x,{cos(\x r)});

    \node[blue] at (2,1.1) {$\sin x$};
    \node[red] at (2,-1.1) {$\cos x$};

    \foreach \x in {-3,-2,-1,1,2,3}
        \draw (\x,0.04) -- (\x,-0.04) node[below] {\small $\x$};
\end{tikzpicture}
```

* Bloch's sphere

```tikz
\begin{tikzpicture}[scale=1.4]
    \shade[ball color=gray!20] (0,0) circle (2);

    \draw[dashed,gray] (0,0) ellipse (2 and 0.6);
    \draw[gray] (2,0) arc (0:-180:2 and 0.6);
    \draw[dashed,gray] (0,0) ellipse (0.65 and 2);

    \draw[->] (0,0) -- (0,2.6) node[above] {$z$};
    \draw[->] (0,0) -- (2.6,0) node[right] {$y$};
    \draw[->] (0,0) -- (-1.5,-1.2) node[below] {$x$};

    \node[above left] at (0,2) {$|0\rangle$};
    \node[below left] at (0,-2) {$|1\rangle$};

    \draw[->,red,very thick]
        (0,0) -- (1.2,1.4) node[above right] {$|\psi\rangle$};

    \draw[dashed] (1.2,1.4) -- (1.2,-0.4) -- (0,0);
    \draw (0,0.6) arc (90:49.4:0.6);
    \node at (0.3,0.85) {$\theta$};
\end{tikzpicture}
```

* first Brillouin zone of hexagonal lattices

```tikz
\begin{tikzpicture}[scale=1.3]
    \fill[blue!8]
        (0:2) -- (60:2) -- (120:2) --
        (180:2) -- (240:2) -- (300:2) -- cycle;

    \draw[thick]
        (0:2) -- (60:2) -- (120:2) --
        (180:2) -- (240:2) -- (300:2) -- cycle;

    \draw[->,gray] (-2.5,0) -- (2.7,0)
        node[right] {$k_x$};

    \draw[->,gray] (0,-2.2) -- (0,2.2)
        node[above] {$k_y$};

    \fill (0,0) circle (1.8pt) node[below left] {$\Gamma$};

    \foreach \a in {0,120,240}{
        \fill[red] (\a:2) circle (2pt);
        \node[red] at (\a:2.25) {$K$};
    }

    \foreach \a in {60,180,300}{
        \fill[blue] (\a:2) circle (2pt);
        \node[blue] at (\a:2.25) {$K'$};
    }

    \coordinate (M) at (1.5,0.866);
    \fill (M) circle (2pt) node[right] {$M$};

    \draw[orange,very thick,->] (0,0) -- (M);
    \draw[orange,very thick,->] (M) -- (2,0);
    \draw[orange,very thick,->] (2,0) -- (0,0);
\end{tikzpicture}
```

* Dirac cone in graphene

```tikz
\begin{tikzpicture}[
    x={(1cm,-0.3cm)},
    y={(0.6cm,0.45cm)},
    z={(0cm,1cm)},
    scale=1.4
]
    \foreach \r in {0.1,0.2,...,1.5}{
        \draw[blue!65,thin,domain=0:360,samples=80]
            plot ({\r*cos(\x)},{\r*sin(\x)},{\r});

        \draw[red!65,thin,domain=0:360,samples=80]
            plot ({\r*cos(\x)},{\r*sin(\x)},{-\r});
    }

    \foreach \a in {0,20,...,340}{
        \draw[blue!65] (0,0,0) --
            ({1.5*cos(\a)},{1.5*sin(\a)},1.5);

        \draw[red!65] (0,0,0) --
            ({1.5*cos(\a)},{1.5*sin(\a)},-1.5);
    }

    \draw[->,thick] (0,0,0) -- (2,0,0)
        node[right] {$k_x$};
    \draw[->,thick] (0,0,0) -- (0,2,0)
        node[right] {$k_y$};
    \draw[->,thick] (0,0,-1.8) -- (0,0,2)
        node[above] {$E$};

    \node at (0,0,2.4) {$E=\pm\hbar v_F|\mathbf{k}|$};
\end{tikzpicture}
```

* phonon disperse in one-dimensional lattice

```tikz
\begin{tikzpicture}[xscale=1.5,yscale=2]
    \draw[->] (-3.5,0) -- (3.5,0)
        node[right] {$ka$};

    \draw[->] (0,0) -- (0,1.4)
        node[above] {$\omega/\omega_{\max}$};

    \draw[blue,very thick,domain=-3.14159:3.14159,samples=150]
        plot (\x,{abs(sin(\x r/2))});

    \draw[dashed] (-3.14159,0) -- (-3.14159,1);
    \draw[dashed] (3.14159,0) -- (3.14159,1);
    \draw[dashed] (-3.14159,1) -- (3.14159,1);

    \node[below] at (-3.14159,0) {$-\pi$};
    \node[below] at (3.14159,0) {$\pi$};
    \node[below left] at (0,0) {$0$};
    \node[left] at (0,1) {$1$};

    \node at (0,-0.5)
        {$\omega(k)=2\sqrt{\frac{C}{M}}
        \left|\sin\frac{ka}{2}\right|$};
\end{tikzpicture}
```

* Feynman's diagram of two electrons interacting

```tikz
\usetikzlibrary{decorations.pathmorphing,arrows.meta}

\begin{tikzpicture}[
    fermion/.style={thick,-{Stealth}},
    photon/.style={
        thick,
        decorate,
        decoration={snake,amplitude=2pt,segment length=6pt}
    }
]
    \coordinate (A) at (0,2);
    \coordinate (B) at (0,-2);

    \draw[fermion] (-2,3) -- (A);
    \draw[fermion] (A) -- (2,3);
    \draw[fermion] (-2,-3) -- (B);
    \draw[fermion] (B) -- (2,-3);

    \draw[photon] (A) -- (B)
        node[midway,right=6pt] {$\gamma$};

    \fill (A) circle (2pt);
    \fill (B) circle (2pt);

    \node[left] at (-2,3) {$e^-$};
    \node[right] at (2,3) {$e^-$};
    \node[left] at (-2,-3) {$e^-$};
    \node[right] at (2,-3) {$e^-$};
\end{tikzpicture}
```

* DFT band calculation process

```tikz
\usetikzlibrary{positioning,shapes.geometric,arrows.meta}

\begin{tikzpicture}[
    node distance=1.2cm,
    process/.style={
        rectangle,rounded corners,draw,
        fill=blue!10,minimum width=3cm,
        minimum height=0.9cm
    },
    decision/.style={
        diamond,draw,fill=orange!15,
        aspect=2
    },
    arrow/.style={thick,-{Stealth}}
]
    \node[process] (start) {Initial structure};
    \node[process,below=of start] (relax) {DFT relaxation};
    \node[decision,below=of relax] (check) {Converged?};
    \node[process,below=of check] (scf) {SCF calculation};
    \node[process,below=of scf] (band) {Band structure};

    \draw[arrow] (start) -- (relax);
    \draw[arrow] (relax) -- (check);
    \draw[arrow] (check) -- node[right] {Yes} (scf);
    \draw[arrow] (scf) -- (band);

    \draw[arrow] (check.east) -- ++(1.5,0)
        node[midway,above] {No} |- (relax.east);
\end{tikzpicture}
```

* double pendulum

```tikz
\usetikzlibrary{calc,angles,quotes}

\begin{tikzpicture}[scale=1.2]
    \coordinate (O) at (0,0);
    \coordinate (A) at (-65:2.5);
    \coordinate (B) at ($(A)+(-120:2)$);

    \draw[very thick] (-0.8,0) -- (0.8,0);
    \foreach \x in {-0.8,-0.6,...,0.6}
        \draw (\x,0) -- ++(0.2,0.2);

    \draw[dashed] (O) -- ++(0,-2.8);
    \draw[dashed] (A) -- ++(0,-2.2);

    \draw[very thick] (O) -- (A)
        node[midway,right] {$l_1$};

    \draw[very thick] (A) -- (B)
        node[midway,left] {$l_2$};

    \fill[blue!70] (A) circle (0.16)
        node[right=5pt] {$m_1$};
    \fill[red!70] (B) circle (0.16)
        node[left=5pt] {$m_2$};

    \draw (0,-0.6) arc (-90:-65:0.6);
    \node at (-77.5:0.85) {$\theta_1$};

    \begin{scope}[shift={(A)}]
        \draw (0,-0.6) arc (-90:-120:0.6);
        \node at (-105:0.85) {$\theta_2$};
    \end{scope}
\end{tikzpicture}
```

* PGFPlots function

```tikz
\usepackage{pgfplots}
\pgfplotsset{compat=1.18}

\begin{tikzpicture}
    \begin{axis}[
        xlabel={$x$},
        ylabel={$y$},
        axis lines=middle,
        grid=major,
        legend pos=north west
    ]
        \addplot[blue,thick,domain=-3:3,samples=100]
            {exp(-x^2)};
        \addlegendentry{$e^{-x^2}$}

        \addplot[red,thick,domain=-3:3,samples=100]
            {1/(1+x^2)};
        \addlegendentry{$(1+x^2)^{-1}$}
    \end{axis}
\end{tikzpicture}
```


* tikz-feynhand

```tikz
\usepackage{tikz-feynhand}

\begin{tikzpicture}
    \begin{feynhand}
        \vertex (a) at (-2,1.5) {$e^-$};
        \vertex (b) at (-2,-1.5) {$e^+$};
        \vertex (c) at (0,0);
        \vertex (d) at (2,0);
        \vertex (e) at (4,1.5) {$\mu^-$};
        \vertex (f) at (4,-1.5) {$\mu^+$};

        \propag[fermion] (a) to (c);
        \propag[fermion] (c) to (b);
        \propag[photon] (c) to (d);
        \propag[fermion] (d) to (e);
        \propag[fermion] (f) to (d);
    \end{feynhand}
\end{tikzpicture}
```

