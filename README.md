# 📚 Gestor de Ciclos & Revisões Espaçadas

Aplicação web interativa (100% client-side em **HTML5, CSS3 e JavaScript Vanilla**) desenvolvida para organizar estudos de alto desempenho por meio de **ciclos intercalados de 121 blocos** combinados a uma **Calculadora Cognitiva de Retenção** baseada na Taxonomia de Bloom, na Teoria da Carga Cognitiva e na Curva de Esquecimento de Ebbinghaus.

🔗 **Acesse o sistema online:** `https://SEU-USUARIO.github.io/gestor-ciclos-revisoes/`

---

## 🎯 Problema Resolvido

Planilhas tradicionais de controle de revisões exigem o cálculo manual de intervalos futuros e a marcação repetitiva em múltiplas abas mensais, tornando o acompanhamento lento e propenso a falhas quando as revisões cruzam de um mês para outro.

Este sistema automatiza todo o fluxo: ao registrar um assunto estudado e avaliar sua dificuldade cognitiva, a aplicação projeta instantaneamente todas as datas de revisão (`R1` a `R5`) em uma agenda unificada e em um calendário mensal contínuo.

---

## ✨ Principais Funcionalidades

* **🔄 Ciclos Sequenciais Intercalados (121 Blocos):**
  * Matriz oficial pré-configurada de `A01` até `A41`, distribuindo o tempo de estudo de forma proporcional entre quatro eixos de disciplinas:
    * **Código `A`:** 41 blocos ($\approx 33,9\%$) — inicia em `A01` e encerra o ciclo em `A41`
    * **Código `B`:** 34 blocos ($\approx 28,1\%$) — inicia em `B01` e encerra em `B34`
    * **Código `C`:** 27 blocos ($\approx 22,3\%$) — inicia em `C01` e encerra em `C27`
    * **Código `E`:** 19 blocos ($\approx 15,7\%$) — inicia em `E01` e encerra em `E19`
  * **Flexibilidade entre Ciclos:** Permite editar os nomes das matérias a qualquer momento e criar novos ciclos após encerrar o bloco 121 (`A41`), preservando todo o histórico e as revisões pendentes dos ciclos anteriores.

* **🧠 Calculadora Cognitiva Integrada:**
  * Calcula automaticamente o índice de dificuldade ($D$) e o fator de retenção ($\text{E-Factor}$) a partir de três parâmetros pedagógicos:
    1. **Complexidade do Processo ($C \in [1..6]$):** *Lembrar, Entender, Aplicar, Analisar, Avaliar, Criar* (Bloom).
    2. **Densidade de Conhecimento ($K \in [1..4]$):** *Factual, Conceitual, Procedural, Metacognitivo*.
    3. **Carga Cognitiva e Esforço ($L \in [1..3]$):** *Novato (3), Intermediário (2), Expert (1)*.
  * **Fórmulas aplicadas:**
    $$D = (C \times K) + L$$
    $$\text{E-Factor} = \max\big(1.3,\;\; 2.5 - 0.03D - 0.1L\big)$$
  * **Regras inteligentes de agendamento:**
    * **Regra de Alto Domínio ($L = 1$):** Omite a revisão de 1 dia e desloca o cronograma para manutenção de longo prazo.
    * **Regra de Reforço Profundo ($D \ge 12$):** Adiciona automaticamente uma 5ª revisão (`R5`) para tópicos classificados como *Difíceis* ou *Muito Difíceis*, respeitando o teto máximo de 60 dias entre revisões.

* **📅 Agenda Unificada & Calendário Mensal Contínuo:**
  * Consolida as revisões de todos os ciclos em uma única fila com filtros por **Atrasadas**, **Para Hoje**, **Próximos 7 Dias** e **Concluídas**.
  * Baixa semântica de revisões por modalidade realizada: **Questões de Banca**, **Exercícios de Fixação**, **Flashcards / Recordação**, **Resumo / Mapa Mental** ou **Reestudo**.
  * Calendário mensal navegável com código de cores por nível de dificuldade (`MD`, `D`, `M`, `F`).

* **📊 Estatísticas, Histórico & Exportação:**
  * Painel analítico com taxa de execução das revisões, dificuldade média por disciplina, incidência de tópicos críticos e proporção das modalidades de revisão.
  * Tabela consolidada pesquisável com exportação direta para planilha (`.csv` compatível com Microsoft Excel).

* **👤 Suporte Multiusuário & Privacidade Local:**
  * Seletor de perfis no cabeçalho permitindo que múltiplas pessoas utilizem o mesmo navegador de forma totalmente isolada.
  * Armazenamento 100% local (`localStorage`), sem envio de dados para servidores externos, acompanhado de **Exportação/Importação de Backup (`.json`)** e reset seguro com trava de confirmação.

---

## 🚀 Como Usar

### Opção 1: Pelo navegador (Online)
Acesse diretamente o link do GitHub Pages no topo desta página. Seus registros ficam salvos automaticamente no navegador do seu dispositivo.

### Opção 2: Localmente no computador
1. Faça o download ou clone este repositório:
   ```bash
   git clone [https://github.com/SEU-USUARIO/gestor-ciclos-revisoes.git](https://github.com/SEU-USUARIO/gestor-ciclos-revisoes.git)