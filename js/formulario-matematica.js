
const formulas = [
    // NÚMEROS
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Porcentaje de una cantidad",
        formula: "\\(P = \\frac{p}{100}\\cdot C\\)",
        descripcion: "Permite calcular una parte de una cantidad total. P es el resultado, p es el porcentaje y C es la cantidad.",
        ejemplo: "El 20% de 150 se calcula como \\(\\frac{20}{100}\\cdot150=30\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Aumento porcentual",
        formula: "\\(V_f = V_i\\left(1+\\frac{p}{100}\\right)\\)",
        descripcion: "Calcula un valor después de aumentarlo en un porcentaje determinado.",
        ejemplo: "Aumentar 200 en un 10%: \\(200\\cdot1{,}10=220\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Disminución porcentual",
        formula: "\\(V_f = V_i\\left(1-\\frac{p}{100}\\right)\\)",
        descripcion: "Calcula un valor después de disminuirlo en un porcentaje determinado.",
        ejemplo: "Disminuir 200 en un 15%: \\(200\\cdot0{,}85=170\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Proporcionalidad directa",
        formula: "\\(y = kx\\)",
        descripcion: "Dos variables son directamente proporcionales cuando su cociente es constante.",
        ejemplo: "Si \\(y=12\\) cuando \\(x=3\\), entonces \\(k=4\\) y la relación es \\(y=4x\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Proporcionalidad inversa",
        formula: "\\(x\\cdot y = k\\)",
        descripcion: "Dos variables son inversamente proporcionales cuando su producto es constante.",
        ejemplo: "Si \\(x=4\\) e \\(y=6\\), entonces \\(k=24\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Potencia de igual base",
        formula: "\\(a^m\\cdot a^n=a^{m+n}\\)",
        descripcion: "Al multiplicar potencias de igual base, se suman sus exponentes.",
        ejemplo: "\\(2^3\\cdot2^2=2^5=32\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "División de potencias de igual base",
        formula: "\\(\\frac{a^m}{a^n}=a^{m-n}\\)",
        descripcion: "Al dividir potencias de igual base distinta de cero, se restan sus exponentes.",
        ejemplo: "\\(\\frac{3^5}{3^2}=3^3=27\\)."
    },
    {
        eje: "numeros",
        categoria: "Números",
        titulo: "Raíz cuadrada",
        formula: "\\(\\sqrt{a^2}=|a|\\)",
        descripcion: "La raíz cuadrada principal de un cuadrado es el valor absoluto de su base.",
        ejemplo: "\\(\\sqrt{(-5)^2}=|-5|=5\\)."
    },

    // ÁLGEBRA Y FUNCIONES
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Ecuación de primer grado",
        formula: "\\(ax+b=0\\Rightarrow x=-\\frac{b}{a}\\)",
        descripcion: "Permite resolver ecuaciones lineales con una incógnita, siempre que \\(a\\neq0\\).",
        ejemplo: "\\(2x-8=0\\Rightarrow x=4\\)."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Producto de una suma por una diferencia",
        formula: "\\((a+b)(a-b)=a^2-b^2\\)",
        descripcion: "Identidad notable que permite desarrollar o factorizar una diferencia de cuadrados.",
        ejemplo: "\\((x+3)(x-3)=x^2-9\\)."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Cuadrado de un binomio",
        formula: "\\((a+b)^2=a^2+2ab+b^2\\)",
        descripcion: "El cuadrado de una suma corresponde al cuadrado del primer término, más el doble producto y el cuadrado del segundo.",
        ejemplo: "\\((x+2)^2=x^2+4x+4\\)."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Función lineal",
        formula: "\\(f(x)=mx\\)",
        descripcion: "Representa una relación proporcional cuya gráfica es una recta que pasa por el origen.",
        ejemplo: "Si \\(m=3\\), entonces \\(f(x)=3x\\)."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Función afín",
        formula: "\\(f(x)=mx+n\\)",
        descripcion: "Función cuya gráfica es una recta. m representa la pendiente y n el intercepto con el eje vertical.",
        ejemplo: "En \\(f(x)=2x+5\\), la pendiente es 2 y el intercepto es 5."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Ecuación cuadrática",
        formula: "\\(ax^2+bx+c=0\\)",
        descripcion: "Ecuación de segundo grado, con \\(a\\neq0\\). Puede resolverse mediante factorización o la fórmula general.",
        ejemplo: "En \\(x^2-5x+6=0\\), las soluciones son 2 y 3."
    },
    {
        eje: "algebra",
        categoria: "Álgebra y funciones",
        titulo: "Fórmula general",
        formula: "\\(x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}\\)",
        descripcion: "Permite encontrar las soluciones de una ecuación cuadrática de la forma \\(ax^2+bx+c=0\\).",
        ejemplo: "En \\(x^2-5x+6=0\\), se obtiene \\(x=2\\) o \\(x=3\\)."
    },

    // GEOMETRÍA
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Área de un rectángulo",
        formula: "\\(A=b\\cdot h\\)",
        descripcion: "El área se obtiene multiplicando la medida de la base por la altura.",
        ejemplo: "Para una base de 8 cm y altura de 4 cm: \\(A=32\\text{ cm}^2\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Área de un triángulo",
        formula: "\\(A=\\frac{b\\cdot h}{2}\\)",
        descripcion: "Corresponde a la mitad del producto entre la base y la altura.",
        ejemplo: "Con base 10 cm y altura 6 cm: \\(A=30\\text{ cm}^2\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Área de un círculo",
        formula: "\\(A=\\pi r^2\\)",
        descripcion: "Permite calcular la superficie de un círculo a partir de su radio.",
        ejemplo: "Para un radio de 3 cm: \\(A=9\\pi\\text{ cm}^2\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Perímetro de una circunferencia",
        formula: "\\(P=2\\pi r\\)",
        descripcion: "Calcula la longitud de una circunferencia utilizando su radio.",
        ejemplo: "Para un radio de 5 cm: \\(P=10\\pi\\text{ cm}\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Teorema de Pitágoras",
        formula: "\\(a^2+b^2=c^2\\)",
        descripcion: "En un triángulo rectángulo, la suma de los cuadrados de los catetos es igual al cuadrado de la hipotenusa.",
        ejemplo: "Con catetos 3 y 4: \\(c=\\sqrt{9+16}=5\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Volumen de un prisma",
        formula: "\\(V=A_b\\cdot h\\)",
        descripcion: "Se calcula multiplicando el área de la base por la altura del prisma.",
        ejemplo: "Si el área de la base es 12 cm² y la altura 5 cm: \\(V=60\\text{ cm}^3\\)."
    },
    {
        eje: "geometria",
        categoria: "Geometría",
        titulo: "Volumen de un cilindro",
        formula: "\\(V=\\pi r^2h\\)",
        descripcion: "Corresponde al área del círculo de la base multiplicada por la altura.",
        ejemplo: "Para radio 2 cm y altura 5 cm: \\(V=20\\pi\\text{ cm}^3\\)."
    },

    // PROBABILIDAD Y ESTADÍSTICA
    {
        eje: "estadistica",
        categoria: "Probabilidad y estadística",
        titulo: "Media aritmética",
        formula: "\\(\\bar{x}=\\frac{x_1+x_2+\\cdots+x_n}{n}\\)",
        descripcion: "Se obtiene sumando todos los datos y dividiendo el resultado por la cantidad de datos.",
        ejemplo: "Para 4, 6 y 8: \\(\\bar{x}=\\frac{4+6+8}{3}=6\\)."
    },
    {
        eje: "estadistica",
        categoria: "Probabilidad y estadística",
        titulo: "Probabilidad de un evento",
        formula: "\\(P(A)=\\frac{\\text{casos favorables}}{\\text{casos posibles}}\\)",
        descripcion: "En un experimento con resultados equiprobables, corresponde al cociente entre los casos favorables y los casos posibles.",
        ejemplo: "Al lanzar un dado justo, la probabilidad de obtener un 2 es \\(\\frac{1}{6}\\)."
    },
    {
        eje: "estadistica",
        categoria: "Probabilidad y estadística",
        titulo: "Probabilidad del complemento",
        formula: "\\(P(A^c)=1-P(A)\\)",
        descripcion: "La probabilidad de que un evento no ocurra es uno menos la probabilidad de que ocurra.",
        ejemplo: "Si \\(P(A)=0{,}3\\), entonces \\(P(A^c)=0{,}7\\)."
    },
    {
        eje: "estadistica",
        categoria: "Probabilidad y estadística",
        titulo: "Probabilidad de eventos independientes",
        formula: "\\(P(A\\cap B)=P(A)\\cdot P(B)\\)",
        descripcion: "Cuando dos eventos son independientes, la probabilidad de que ambos ocurran es el producto de sus probabilidades.",
        ejemplo: "Si ambos tienen probabilidad \\(\\frac{1}{2}\\), la probabilidad conjunta es \\(\\frac{1}{4}\\)."
    },
    {
        eje: "estadistica",
        categoria: "Probabilidad y estadística",
        titulo: "Mediana",
        formula: "\\(\\text{Mediana}=\\text{dato central}\\)",
        descripcion: "Es el valor que queda en el centro cuando los datos están ordenados. Si hay una cantidad par de datos, se promedian los dos centrales.",
        ejemplo: "En 2, 4, 7, 9 y 10, la mediana es 7."
    }
];

const formulaGrid = document.getElementById("formulaGrid");
const formulaSearch = document.getElementById("formulaSearch");
const clearSearch = document.getElementById("clearSearch");
const formulaCount = document.getElementById("formulaCount");
const resultsText = document.getElementById("resultsText");
const formulaEmpty = document.getElementById("formulaEmpty");
const filterButtons = document.querySelectorAll(".formula-filter");
const resetFilters = document.getElementById("resetFilters");

let activeFilter = "todos";

const categoryIcons = {
    numeros: "calculator",
    algebra: "function-square",
    geometria: "shapes",
    estadistica: "chart-no-axes-combined"
};

function normalizeText(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function renderFormulas() {
    const searchTerm = normalizeText(formulaSearch.value);

    const filteredFormulas = formulas.filter((item) => {
        const matchesCategory =
            activeFilter === "todos" || item.eje === activeFilter;

        const searchableText = normalizeText(
            `${item.titulo} ${item.categoria} ${item.descripcion} ${item.ejemplo}`
        );

        const matchesSearch = searchableText.includes(searchTerm);

        return matchesCategory && matchesSearch;
    });

    formulaCount.textContent = filteredFormulas.length;
    resultsText.textContent =
        filteredFormulas.length === formulas.length
            ? "Mostrando todas las fórmulas"
            : `Mostrando ${filteredFormulas.length} de ${formulas.length} fórmulas`;

    clearSearch.hidden = formulaSearch.value.length === 0;
    formulaEmpty.hidden = filteredFormulas.length !== 0;
    formulaGrid.hidden = filteredFormulas.length === 0;

    formulaGrid.innerHTML = filteredFormulas.map((item) => `
        <article class="formula-card">
            <div class="formula-card-top">
                <span class="formula-category">
                    <i data-lucide="${categoryIcons[item.eje]}"></i>
                    ${item.categoria}
                </span>
            </div>

            <h3>${item.titulo}</h3>

            <div class="formula-expression">
                ${item.formula}
            </div>

            <p class="formula-description">
                ${item.descripcion}
            </p>

            <div class="formula-example">
                <strong>EJEMPLO</strong>
                <p>${item.ejemplo}</p>
            </div>
        </article>
    `).join("");

    if (window.lucide) {
        window.lucide.createIcons();
    }

    typesetFormulas();
}

function typesetFormulas() {
    if (!window.MathJax || !window.MathJax.typesetPromise) {
        return;
    }

    window.MathJax.typesetPromise([formulaGrid]).catch((error) => {
        console.error("Error renderizando fórmulas:", error);
    });
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        filterButtons.forEach((filter) => {
            const isActive = filter === button;
            filter.classList.toggle("active", isActive);
            filter.setAttribute("aria-pressed", String(isActive));
        });

        renderFormulas();
    });

    button.setAttribute(
        "aria-pressed",
        String(button.classList.contains("active"))
    );
});

formulaSearch.addEventListener("input", renderFormulas);

clearSearch.addEventListener("click", () => {
    formulaSearch.value = "";
    renderFormulas();
    formulaSearch.focus();
});

resetFilters.addEventListener("click", () => {
    activeFilter = "todos";
    formulaSearch.value = "";

    filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === "todos";
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    renderFormulas();
});

renderFormulas();
