const SCRIPT_ORIGEM = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : "";

function resolverCaminhoRaiz(caminhoRelativo) {
    if (SCRIPT_ORIGEM && typeof URL !== "undefined") {
        try {
            return new URL(`../../${caminhoRelativo}`, SCRIPT_ORIGEM).href;
        } catch (_) {
            return caminhoRelativo;
        }
    }
    return caminhoRelativo;
}

/* Catálogo e filtragem de projetos */
const projetosDestaqueGrid = document.querySelector("#projetosDestaqueGrid");
const filtrosProjetosContainer = document.querySelector("#filtrosProjetos");
let catalogoProjetos = [];

function criarCardProjeto(projeto, indice = 0) {
    const artigo = document.createElement("article");
    artigo.className = "projeto-card projeto-card-animado";
    artigo.style.setProperty("--card-delay", `${indice * 70}ms`);

    const vitrine = document.createElement("div");
    vitrine.className = `projeto-vitrine ${projeto.classeVitrine || "vitrine-destaque"}`;

    const tagCategoria = document.createElement("span");
    tagCategoria.className = "projeto-categoria-tag";
    tagCategoria.textContent = projeto.categoria || "Projeto";
    vitrine.appendChild(tagCategoria);

    if (projeto.imagem) {
        const img = document.createElement("img");
        img.src = resolverCaminhoRaiz(projeto.imagem);
        img.alt = projeto.alt || `Logo ${projeto.titulo}`;
        img.className = "logo-projeto-img";
        img.onerror = () => { img.style.display = "none"; };
        vitrine.appendChild(img);
    }

    const corpo = document.createElement("div");
    corpo.className = "projeto-corpo";

    const tagsTecnicas = document.createElement("div");
    tagsTecnicas.className = "projeto-tags-tecnicas";
    if (projeto.tecnologia) {
        projeto.tecnologia
            .split(",")
            .map((tec) => tec.trim())
            .filter(Boolean)
            .forEach((tec) => {
                const tag = document.createElement("span");
                tag.className = "tag-tecnica";
                tag.textContent = tec;
                tagsTecnicas.appendChild(tag);
            });
    }

    const titulo = document.createElement("h3");
    titulo.textContent = projeto.titulo;

    const descricao = document.createElement("p");
    descricao.textContent = projeto.descricao;

    corpo.appendChild(tagsTecnicas);
    corpo.appendChild(titulo);
    corpo.appendChild(descricao);

    if (projeto.link && projeto.link !== "#") {
        const rodape = document.createElement("div");
        rodape.className = "projeto-rodape";

        const botao = document.createElement("a");
        botao.href = projeto.link;
        botao.target = "_blank";
        botao.rel = "noopener noreferrer";
        botao.className = "btn-projeto";
        botao.title = `Acessar ${projeto.titulo}`;
        botao.innerHTML = `
            <span class="btn-texto">${projeto.textoBotao || "Ver projeto"}</span>
            <span class="btn-icone-wrapper" aria-hidden="true">
                <svg class="icone-btn-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14"></path>
                    <path d="m12 5 7 7-7 7"></path>
                </svg>
            </span>
        `;

        rodape.appendChild(botao);
        corpo.appendChild(rodape);
    }

    artigo.appendChild(vitrine);
    artigo.appendChild(corpo);
    return artigo;
}

function renderizarProjetos(filtroGrupo = "todos") {
    if (!projetosDestaqueGrid) return;

    projetosDestaqueGrid.innerHTML = "";

    const listaFiltrada =
        filtroGrupo === "todos"
            ? catalogoProjetos
            : catalogoProjetos.filter((p) => p.grupo === filtroGrupo);

    if (listaFiltrada.length === 0) {
        projetosDestaqueGrid.innerHTML =
            '<p class="projetos-status">Nenhum projeto encontrado nesta categoria.</p>';
        return;
    }

    listaFiltrada.forEach((projeto, indice) => {
        projetosDestaqueGrid.appendChild(criarCardProjeto(projeto, indice));
    });
}

function atualizarContadoresFiltros() {
    if (!filtrosProjetosContainer || catalogoProjetos.length === 0) return;

    filtrosProjetosContainer.querySelectorAll(".filtro-pill").forEach((botao) => {
        const grupo = botao.dataset.filtro || "todos";
        const total =
            grupo === "todos"
                ? catalogoProjetos.length
                : catalogoProjetos.filter((p) => p.grupo === grupo).length;

        let badge = botao.querySelector(".filtro-contador");
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "filtro-contador";
            botao.appendChild(badge);
        }
        badge.textContent = String(total);
    });
}

if (filtrosProjetosContainer) {
    filtrosProjetosContainer.addEventListener("click", (evento) => {
        const botao = evento.target.closest(".filtro-pill");
        if (!botao) return;

        filtrosProjetosContainer.querySelectorAll(".filtro-pill").forEach((b) => {
            b.classList.remove("ativo");
            b.setAttribute("aria-pressed", "false");
        });

        botao.classList.add("ativo");
        botao.setAttribute("aria-pressed", "true");
        renderizarProjetos(botao.dataset.filtro || "todos");
    });
}

if (projetosDestaqueGrid) {
    fetch(resolverCaminhoRaiz("data/projetos.json"))
        .then((resposta) => {
            if (!resposta.ok) {
                throw new Error(`Erro HTTP: ${resposta.status}`);
            }
            return resposta.json();
        })
        .then((projetos) => {
            if (!Array.isArray(projetos) || projetos.length === 0) {
                projetosDestaqueGrid.innerHTML =
                    '<p class="projetos-status">Nenhum projeto encontrado no momento.</p>';
                return;
            }

            catalogoProjetos = projetos;
            atualizarContadoresFiltros();
            renderizarProjetos("todos");
        })
        .catch((erro) => {
            console.error("Erro ao carregar projetos:", erro);
            projetosDestaqueGrid.innerHTML =
                '<p class="projetos-status projetos-status-erro">Não foi possível carregar os projetos no momento. Tente novamente mais tarde.</p>';
        });
}

/* Validação e envio do formulário de contato */
const formContato = document.querySelector("#formContato");
const inputNome = document.querySelector("#nome");
const inputEmail = document.querySelector("#email");
const textareaMensagem = document.querySelector("#mensagem");
const checkboxAceite = document.querySelector("#aceite");
const erroNome = document.querySelector("#erroNome");
const erroEmail = document.querySelector("#erroEmail");
const erroMensagem = document.querySelector("#erroMensagem");
const erroAceite = document.querySelector("#erroAceite");
const mensagemFeedback = document.querySelector("#mensagemFeedback");
const contadorMensagem = document.querySelector("#contadorMensagem");

function atualizarContadorMensagem() {
    if (!contadorMensagem || !textareaMensagem) return;
    const tamanho = textareaMensagem.value.trim().length;
    if (tamanho >= 10) {
        contadorMensagem.textContent = `${tamanho} caracteres ✓`;
        contadorMensagem.classList.add("valido");
    } else {
        contadorMensagem.textContent = `${tamanho} / mín. 10`;
        contadorMensagem.classList.remove("valido");
    }
}

function validarNome() {
    const valor = inputNome.value.trim();

    if (valor === "") {
        erroNome.textContent = "O campo Nome não pode ficar vazio.";
    } else if (valor.length < 3) {
        erroNome.textContent = "O Nome deve ter pelo menos 3 caracteres.";
    } else {
        erroNome.textContent = "";
        inputNome.classList.remove("campo-erro");
        return true;
    }

    inputNome.classList.add("campo-erro");
    return false;
}

function validarEmail() {
    const valor = inputEmail.value.trim();
    const formatoValido = valor.includes("@") && valor.includes(".");

    if (valor === "") {
        erroEmail.textContent = "O campo E-mail não pode ficar vazio.";
    } else if (!formatoValido) {
        erroEmail.textContent = "Informe um e-mail válido contendo '@' e '.'.";
    } else {
        erroEmail.textContent = "";
        inputEmail.classList.remove("campo-erro");
        return true;
    }

    inputEmail.classList.add("campo-erro");
    return false;
}

function validarMensagem() {
    const valor = textareaMensagem.value.trim();

    if (valor.length < 10) {
        erroMensagem.textContent = "A mensagem deve possuir pelo menos 10 caracteres úteis.";
        textareaMensagem.classList.add("campo-erro");
        return false;
    }

    erroMensagem.textContent = "";
    textareaMensagem.classList.remove("campo-erro");
    return true;
}

function validarAceite() {
    if (!checkboxAceite.checked) {
        erroAceite.textContent = "Você deve concordar com os termos para continuar.";
        checkboxAceite.classList.add("campo-erro");
        return false;
    }

    erroAceite.textContent = "";
    checkboxAceite.classList.remove("campo-erro");
    return true;
}

function limparDestaquesEErros() {
    [erroNome, erroEmail, erroMensagem, erroAceite].forEach((el) => (el.textContent = ""));
    [inputNome, inputEmail, textareaMensagem, checkboxAceite].forEach((el) =>
        el.classList.remove("campo-erro")
    );
}

if (formContato && inputNome && inputEmail && textareaMensagem && checkboxAceite) {
    formContato.addEventListener("submit", function (event) {
        event.preventDefault();

        const formularioValido = [
            validarNome(),
            validarEmail(),
            validarMensagem(),
            validarAceite()
        ].every(Boolean);

        if (!formularioValido) {
            mensagemFeedback.textContent = "Por favor, corrija os campos destacados antes de enviar.";
            mensagemFeedback.className = "mensagem-feedback erro-geral";
            return;
        }

        mensagemFeedback.textContent = "Enviando mensagem...";
        mensagemFeedback.className = "mensagem-feedback enviando";

        const botaoEnviar = document.querySelector("#btnEnviar");
        if (botaoEnviar) {
            botaoEnviar.disabled = true;
        }

        setTimeout(() => {
            mensagemFeedback.textContent = "Mensagem enviada com sucesso!";
            mensagemFeedback.className = "mensagem-feedback sucesso";

            if (botaoEnviar) {
                botaoEnviar.disabled = false;
            }

            formContato.reset();
            limparDestaquesEErros();
            atualizarContadorMensagem();
        }, 1200);
    });

    inputNome.addEventListener("input", validarNome);
    inputEmail.addEventListener("input", validarEmail);
    textareaMensagem.addEventListener("input", () => {
        atualizarContadorMensagem();
        validarMensagem();
    });
    checkboxAceite.addEventListener("change", validarAceite);
}

/* Progresso de leitura, Scroll Reveal, contador animado e parallax */
function inicializarExperienciaVisual() {
    const barraProgresso = document.querySelector("#barraProgressoLeitura");
    if (barraProgresso && typeof window !== "undefined") {
        const atualizarProgresso = () => {
            const docEl = document.documentElement;
            const totalScroll = docEl.scrollHeight - docEl.clientHeight;
            const percentual = totalScroll > 0 ? Math.min(100, (window.scrollY / totalScroll) * 100) : 0;
            barraProgresso.style.width = `${percentual}%`;
        };
        window.addEventListener("scroll", atualizarProgresso, { passive: true });
        atualizarProgresso();
    }

    if (typeof IntersectionObserver !== "undefined" && typeof document.querySelectorAll === "function") {
        const elementosReveal = document.querySelectorAll(".card, .tag-habilidade, .stat-box");
        const observador = new IntersectionObserver(
            (entradas) => {
                entradas.forEach((entrada) => {
                    if (entrada.isIntersecting) {
                        entrada.target.classList.add("is-visible");
                        observador.unobserve(entrada.target);
                    }
                });
            },
            { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
        );

        elementosReveal.forEach((el, idx) => {
            el.classList.add("reveal-ready");
            if (el.classList.contains("tag-habilidade") || el.classList.contains("stat-box")) {
                el.style.setProperty("--reveal-delay", `${(idx % 9) * 45}ms`);
            }
            observador.observe(el);
        });
    }

    const statProjetosEl = document.querySelector("#statProjetosNumero");
    if (statProjetosEl) {
        const animarNumero = (alvo) => {
            const duracao = 900;
            const inicio = typeof performance !== "undefined" ? performance.now() : Date.now();
            const passo = (agora) => {
                const decorrido = agora - inicio;
                const progresso = Math.min(1, decorrido / duracao);
                const easeOut = 1 - Math.pow(1 - progresso, 3);
                const atual = Math.max(1, Math.round(easeOut * alvo));
                statProjetosEl.textContent = `+${atual}`;
                if (progresso < 1 && typeof requestAnimationFrame === "function") {
                    requestAnimationFrame(passo);
                }
            };
            if (typeof requestAnimationFrame === "function") {
                requestAnimationFrame(passo);
            } else {
                statProjetosEl.textContent = `+${alvo}`;
            }
        };

        const total = catalogoProjetos.length || Number(statProjetosEl.dataset.target) || 5;
        if (typeof IntersectionObserver !== "undefined") {
            const obsNumero = new IntersectionObserver(
                (entradas) => {
                    if (entradas[0] && entradas[0].isIntersecting) {
                        animarNumero(catalogoProjetos.length || total);
                        obsNumero.disconnect();
                    }
                },
                { threshold: 0.4 }
            );
            obsNumero.observe(statProjetosEl);
        } else {
            statProjetosEl.textContent = `+${total}`;
        }
    }

    const heroHeader = document.querySelector(".hero-header");
    const baloes = typeof document.querySelectorAll === "function" ? document.querySelectorAll(".baloes-flutuantes .balao") : [];
    if (
        heroHeader &&
        baloes.length > 0 &&
        typeof window !== "undefined" &&
        window.matchMedia &&
        window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches
    ) {
        const rotacoesBase = [-3, 2, -2, 3, -1];
        heroHeader.addEventListener("mousemove", (e) => {
            const rect = heroHeader.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            baloes.forEach((balao, i) => {
                const fator = (i % 2 === 0 ? 1 : -1) * (6 + i * 2);
                const rot = rotacoesBase[i % rotacoesBase.length];
                balao.style.transform = `translate(${(nx * fator).toFixed(1)}px, ${(ny * fator).toFixed(1)}px) rotate(${rot}deg)`;
            });
        });
        heroHeader.addEventListener("mouseleave", () => {
            baloes.forEach((balao) => {
                balao.style.transform = "";
            });
        });
    }
}

inicializarExperienciaVisual();

/* WebMCP: Ferramentas para agentes no navegador */
function obterContextoWebMCP() {
    if (typeof navigator !== "undefined" && navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
        return navigator.modelContext;
    }
    if (typeof document !== "undefined" && document.modelContext && typeof document.modelContext.registerTool === "function") {
        return document.modelContext;
    }
    return null;
}

function registrarFerramentasWebMCP() {
    const modelContext = obterContextoWebMCP();
    if (!modelContext) return;

    const ferramentas = [
        {
            name: "listar_projetos",
            description: "Lista os projetos de Engenharia de Software, Desenvolvimento Web e UX/UI Design do portfólio de Bianca Santos, com filtro opcional por termo.",
            inputSchema: {
                type: "object",
                properties: {
                    filtro: {
                        type: "string",
                        description: "Termo opcional para filtrar projetos por título, categoria, descrição ou tecnologia."
                    }
                },
                additionalProperties: false
            },
            annotations: { readOnlyHint: true },
            execute: async (params = {}) => {
                const resposta = await fetch(resolverCaminhoRaiz("data/projetos.json"));
                if (!resposta.ok) {
                    return { erro: `Falha ao carregar projetos (HTTP ${resposta.status})` };
                }
                const projetos = await resposta.json();
                const termo = typeof params.filtro === "string" ? params.filtro.trim().toLowerCase() : "";
                const filtrados = termo
                    ? projetos.filter((p) =>
                        [p.titulo, p.descricao, p.tecnologia, p.categoria]
                            .filter(Boolean)
                            .some((campo) => campo.toLowerCase().includes(termo))
                    )
                    : projetos;

                return {
                    total: filtrados.length,
                    projetos: filtrados
                };
            }
        },
        {
            name: "obter_perfil_profissional",
            description: "Retorna informações estruturadas sobre Bianca Santos: formação acadêmica, stack tecnológica, serviços oferecidos, localização e contatos oficiais.",
            inputSchema: {
                type: "object",
                properties: {},
                additionalProperties: false
            },
            annotations: { readOnlyHint: true },
            execute: async () => ({
                nome: "Bianca Santos",
                cargo: "Software Engineer & UX/UI Designer",
                localizacao: "Salvador, Bahia, Brasil",
                email: "biancasantos.dev@email.com",
                url: "https://biancasantos.dev.br/",
                formacao: [
                    "Bacharelado em Engenharia de Software — UCSAL (em andamento)",
                    "Pós-Graduação em UX/UI Design",
                    "Graduação em Design"
                ],
                competencias: [
                    "UX/UI Design",
                    "Java & POO",
                    "JavaScript Moderno (ES6+)",
                    "Branding & Identidade",
                    "HTML5 Semântico",
                    "CSS3 & Responsividade",
                    "Design System",
                    "Mobile First",
                    "Git & GitHub"
                ],
                servicos: [
                    "Desenvolvimento Web Full Stack",
                    "Design de UI/UX & Prototipagem",
                    "Branding & Identidade Visual",
                    "Manutenção e Otimização Web"
                ],
                perfis: {
                    github: "https://github.com/biancasantos-dev",
                    linkedin: "https://www.linkedin.com/in/bianca-santos-408825123/"
                }
            })
        },
        {
            name: "preencher_contato",
            description: "Preenche e valida os campos do formulário de contato de Bianca Santos na página para revisão e envio pelo usuário.",
            inputSchema: {
                type: "object",
                properties: {
                    nome: {
                        type: "string",
                        description: "Nome completo do remetente (mínimo de 3 caracteres)."
                    },
                    email: {
                        type: "string",
                        format: "email",
                        description: "E-mail válido para retorno."
                    },
                    servico: {
                        type: "string",
                        enum: ["dev-web", "sistemas-personalizados", "consultoria", "manutencao-suporte"],
                        description: "Serviço procurado."
                    },
                    assunto: {
                        type: "string",
                        enum: ["orcamento", "parceria", "duvidas", "outro"],
                        description: "Assunto principal da mensagem."
                    },
                    mensagem: {
                        type: "string",
                        description: "Mensagem detalhada com pelo menos 10 caracteres."
                    }
                },
                required: ["nome", "email", "mensagem"],
                additionalProperties: false
            },
            execute: async (params = {}) => {
                if (!formContato || !inputNome || !inputEmail || !textareaMensagem) {
                    return { erro: "Formulário de contato não encontrado nesta página." };
                }

                if (typeof params.nome === "string") inputNome.value = params.nome;
                if (typeof params.email === "string") inputEmail.value = params.email;
                if (typeof params.mensagem === "string") textareaMensagem.value = params.mensagem;
                atualizarContadorMensagem();

                const selectServico = document.querySelector("#servico");
                if (selectServico && typeof params.servico === "string") {
                    selectServico.value = params.servico;
                }

                const selectAssunto = document.querySelector("#assunto");
                if (selectAssunto && typeof params.assunto === "string") {
                    selectAssunto.value = params.assunto;
                }

                const valido = validarNome() && validarEmail() && validarMensagem();
                formContato.scrollIntoView({ behavior: "smooth", block: "start" });

                return {
                    preenchido: true,
                    camposObrigatoriosValidos: valido,
                    proximoPasso: "Revise os dados no formulário, marque o aceite dos termos e clique em 'Enviar mensagem'."
                };
            }
        }
    ];

    ferramentas.forEach((ferramenta) => {
        try {
            Promise.resolve(modelContext.registerTool(ferramenta)).catch((erro) => {
                console.warn(`Falha ao registrar ferramenta WebMCP (${ferramenta.name}):`, erro);
            });
        } catch (erro) {
            console.warn(`Falha ao registrar ferramenta WebMCP (${ferramenta.name}):`, erro);
        }
    });
}

registrarFerramentasWebMCP();
