# Portifolio - Yago Fellipe Amorim

Portifolio profissional com apresentacao, stack, demos comerciais, paginas de produto e estudos de caso dos produtos entregues.

## Objetivo

Apresentar produtos web e mobile com foco em confiabilidade, fluxos reais de negocio, capacidade de adaptacao por cliente e qualidade de entrega.

O portfolio nao deve vender telas ou funcionalidades apenas planejadas. Uma funcionalidade so deve ser apresentada como existente quando estiver implementada, testada e validada no fluxo real correspondente.

## Projetos em destaque no portfolio

A vitrine principal prioriza cinco cases, seguindo a direção visual premium aprovada:

- **Perifa Pro** — plataforma esportiva; vídeo original de abertura, seguido por notebook e capturas reais da interface.
- **Estância Renascer Belvedere** — site institucional/comercial para um espaço específico de eventos.
- **Horti Fruit / Varejão do Povo** — experiência digital de varejo; confirmar o nome comercial final antes de consolidar a marca.
- **Portal RH** — sistema interno para rotinas corporativas.

- **Lanchonete** — cardápio digital e gestão operacional.

A seção Engenharia distingue os papéis de Radar, Cérebro Central, Central Bridge, IA assistiva e agentes Android e Windows. A vitrine não consulta o painel privado nem indica disponibilidade em tempo real. As [fichas de caso](comercial/estudos-caso.html) separam demonstração, piloto e homologação.

Outros produtos permanecem no repositório e podem receber páginas ou experiências próprias em etapas futuras. O EventsRP não faz parte da seleção principal enquanto estiver em acabamento.

### Padrão visual de apresentação

- Página principal branca, editorial, minimalista e masculina, com a assinatura **“Yago Dev. — Ideias que ganham forma.”**
- Cada projeto abre uma experiência própria; nenhum vídeo toca automaticamente na home.
- Usar somente capturas reais para representar interfaces existentes.
- Na vitrine, use miniaturas WebP a partir das capturas reais, mantendo os originais nas apresentações. Os dois WebPs atuais têm 960 px de largura e somam 121.538 bytes; os pixels das capturas completas e o vídeo original não foram alterados. O teste Chromium valida o carregamento, o peso das miniaturas e a abertura das capturas originais nos respectivos cases.
- Vídeos e capturas ficam em `assets/projetos/<slug-do-projeto>/`.
- O padrão reutilizável para futuras experiências por nicho está em [docs/EXPERIENCIAS_CINEMATOGRAFICAS.md](docs/EXPERIENCIAS_CINEMATOGRAFICAS.md).

## Modelo comercial

- cada sistema web aparece como produto independente
- o portfolio aponta para demos controladas
- cada produto possui pagina curta de venda em `produtos/`
- existe uma visao comercial enxuta em `comercial/visao-geral.html`
- a venda acontece em cima do produto-base com adaptacao por cliente
- o Amorim PDV Mobile (`LeitorCodigo`) é um aplicativo independente. Pode atuar como leitor para lojas que já têm sistema; o fluxo de estoque e vendas sem integração ainda precisa de homologação no Android. Horti Fruit/Varejão é opcional.

## Regra de qualidade para apresentacao

Antes de marcar um produto como pronto para venda, revisar:

- [ ] Fluxo principal completo de ponta a ponta
- [ ] Persistencia real de dados
- [ ] Autenticacao, autorizacao e isolamento de dados validados
- [ ] Validacoes de entrada e tratamento de erros
- [ ] Estados vazios, loading, sucesso e falha tratados
- [ ] Operacoes criticas protegidas contra duplicidade e inconsistencias
- [ ] Testes automatizados para regras criticas
- [ ] Logs e observabilidade suficientes para diagnosticar problemas
- [ ] Backup e estrategia de recuperacao definidos quando houver dados persistentes
- [ ] Deploy reproduzivel e configuracao de ambiente documentada
- [ ] Seguranca basica revisada antes de qualquer uso comercial
- [ ] Performance/concorrrencia revisadas para o volume esperado
- [ ] Documentacao coerente com o que realmente esta implementado
- [ ] Demo sem botoes mortos ou telas que aparentem funcionalidades inexistentes

### Status de apresentacao

- 🟢 **Pronto para apresentar:** fluxo real validado e riscos criticos controlados.
- 🟡 **Em acabamento:** produto funcional, mas ainda existe trabalho de hardening ou validacao.
- 🔴 **Nao apresentar como produto pronto:** conceito, modulo parcial ou funcionalidade sem fluxo completo.
- 💰 **Potencial comercial:** produto com nicho claro e capacidade de reutilizacao/adaptacao.

## Auditoria dos produtos

### Hamburgueria

**Posicionamento:** SaaS operacional para lanchonetes/restaurantes.

Prioridades de validacao:

- fluxo pedido → producao → pagamento → despacho → entrega/retirada
- PDV e canais de venda
- estoque/receitas e consistencia financeira
- entregadores e acompanhamento de entrega
- idempotencia em operacoes criticas e webhooks
- isolamento multi-tenant
- filas, Redis, observabilidade e recuperacao de falhas
- testes de concorrencia e regras de permissao

**Meta:** ser apresentado como sistema operacional de negocio, nao como dashboard demonstrativo.

### Perifa Pro

**Posicionamento:** plataforma SaaS/ecossistema para campeonatos, ligas e organizadores esportivos.

Prioridades de validacao:

- ciclo completo de campeonato
- equipes, atletas, partidas, tabela e resultados
- pagamentos/taxas quando aplicaveis
- fotos, patrocinadores e vitrine comercial
- tenant isolation e permissoes
- operacao com crescimento de usuarios e eventos
- mobile, web e API mantendo o mesmo dominio de negocio
- monetizacao real sem depender de dados ficticios

**Meta:** transformar a boa base tecnica em produto esportivo comercialmente operacional.

### Varejao do Povo

**Posicionamento:** varejo/PDV/e-commerce reutilizavel.

Prioridades de validacao:

- catalogo → carrinho → checkout → pagamento → operacao
- estoque e consistencia de venda
- atualizacao em tempo real e fallback
- autenticacao e autorizacao administrativas
- seguranca de sessoes/tokens e segredos
- concorrencia em estoque e checkout
- logs, backup, monitoramento e recuperacao
- testes de carga para o volume comercial esperado

**Observacao:** a origem em um negocio real continua sendo uma vantagem de produto, mas o portfolio nao deve sugerir validacao operacional atual que nao tenha sido realizada.

### Salão da Lu

**Posicionamento:** plataforma vertical para saloes/beleza.

Prioridades de validacao:

- agenda sem conflito de horarios
- clientes e historico
- servicos, profissionais e disponibilidade
- financeiro e fechamento
- notificacoes quando aplicaveis
- web + mobile com regras de negocio consistentes
- isolamento por cliente para futura venda como SaaS
- testes de concorrencia na agenda
- LGPD, permissoes e auditoria

**Meta:** virar produto-base reutilizavel para outros saloes, nao apenas sistema de um cliente.

### Barbearia do Arthur

**Posicionamento:** vertical para barbearias.

Prioridades de validacao:

- agenda e disponibilidade
- clientes e historico
- servicos e profissionais
- fluxo de atendimento e fechamento
- financeiro quando aplicavel
- notificacoes e confirmacoes
- seguranca e permissao por papel
- testes de conflitos de agenda
- preparo para reutilizacao em outras barbearias

**Nota:** confirmar o repositorio correto antes de declarar este produto como auditado no GitHub; nao associar um repositorio de terceiro apenas pelo nome.

### Estancia Renascer Belvedere

**Posicionamento:** site institucional/comercial para espaco de eventos.

Prioridades de validacao:

- apresentacao do espaco → interesse → contato/reserva
- calendario e disponibilidade quando houver agenda online
- formularios e notificacoes
- SEO tecnico e compartilhamento social
- performance, acessibilidade e responsividade
- tratamento de erros e disponibilidade
- conteudo comercial coerente com a oferta real

**Meta:** produto simples, rapido e confiavel, com foco em conversao, sem simular um sistema de reservas que nao esteja efetivamente implementado.

### LeitorCodigo Mobile

**Posicionamento:** app Android independente para leitura e operação móvel, com conectores opcionais por loja.

Prioridades de validacao:

- leitura real de codigo
- para o modo integrado, validar o conector escolhido por loja
- para o modo independente, validar catálogo local, entrada, baixa e venda persistente no Android
- tratamento offline/instabilidade quando necessario
- sincronizacao e duplicidade
- autenticacao do dispositivo/usuario
- logs e diagnostico de erros
- testes em dispositivos reais

## Ordem recomendada de endurecimento

1. Hamburgueria — maior potencial de SaaS operacional e necessidade de confiabilidade.
2. Perifa Pro — consolidar o ecossistema e monetizacao.
3. Varejao — transformar a experiencia existente em produto reutilizavel.
4. Salão da Lu — fechar o vertical de agenda/financeiro e preparar productizacao.
5. Barbearia do Arthur — completar e validar o vertical.
6. LeitorCodigo — homologar separadamente leitura integrada e operação autônoma.
7. Estancia — finalizar conversao, SEO, acessibilidade e confiabilidade.

## Tecnologias

- HTML
- CSS
- JavaScript
- PHP/Laravel/Node.js conforme o produto
- MySQL
- React
- Flutter
- Docker/CI quando aplicavel

## Principio de trabalho

> Se eu nao teria coragem de colocar o sistema na operacao de um cliente, ele ainda nao esta pronto para ser vendido como pronto.

O uso de IA/Codex deve acelerar implementacao, testes, refatoracao, auditoria e documentacao. A decisao de produto, arquitetura, validacao e aceite continua sendo responsabilidade do desenvolvedor.

## Publicacao

- GitHub Pages: https://japaprp.github.io/portifolio/

## Inventário público e validação

- [Catálogo público](https://japaprp.github.io/portifolio/#catalogo): páginas comerciais, produtos e apresentações.
- O workflow Portfolio checks valida links locais, âncoras, sitemap e navegação com Chromium. A descoberta de repositórios consulta apenas o perfil público e sinaliza nomes novos para revisão; não publica cases nem lista projetos privados.
- As páginas do sitemap devem declarar no HTML a mesma URL canônica, um título, uma descrição e um idioma, sem diretiva de não indexação conflitante. O workflow verifica essas regras antes de publicar. O sitemap e as canônicas sinalizam as URLs preferidas; não garantem indexação.
- O CI executa axe-core no Chromium em oito estados representativos, entre home, menu, apresentação de projeto, estudos de caso, página de produto e demo. A automação detecta regressões nas regras verificáveis, mas não substitui revisão manual com teclado e leitor de tela, nem certifica conformidade WCAG.
- No Chromium, o CI também percorre a navegação real por teclado e confere os nomes, funções e regiões da árvore acessível da home, do menu mobile, da apresentação do Portal RH e da demo da Lanchonete. Isso não equivale a testar a fala de um leitor de tela.
- Um repositório público recém-descoberto não é automaticamente um produto homologado. A curadoria e a evidência de uso são independentes.
- Registros operacionais, tokens, backups e auditorias internas não devem ser colocados neste repositório. Remoção da árvore atual não apaga revisões históricas.
- Em caso de regressão após publicação, reverter o merge via novo commit; não reescrever o histórico. Conferir a home, catálogo e demos após a reversão.

## Como executar localmente

1. Abra o arquivo `index.html` no navegador.
2. Opcional: use uma extensao de Live Server no VS Code.

## Contato

- WhatsApp: +55 16 99114-5034
