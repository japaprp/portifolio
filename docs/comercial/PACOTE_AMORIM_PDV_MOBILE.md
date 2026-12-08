# Pacote Comercial: Amorim PDV Mobile

## Posicionamento

Aplicativo independente de leitura e operação móvel. Há dois cenários: leitor com integração opcional ao sistema da loja, ou operação no celular sem computador. Horti Fruit/Varejão é um conector opcional.

## Para quem serve

- cliente que quer mobilidade sem trocar todo o sistema
- negocio com operacao em mesa, balcao, caixa ou cozinha
- empresa que já tem site ou ERP e quer um leitor móvel
- pequeno comércio que quer cadastrar produtos e registrar entradas, baixas e vendas pelo celular, sujeito à homologação do modo autônomo

## O que resolve

- operacao presa no computador
- atendimento lento
- baixa visibilidade de fila e preparo
- dificuldade de leitura/cadastro em movimento
- excesso de tela para cada perfil

## Escopo base da entrega

- login por tenant, perfil e licenca
- operacao por nicho
- leitura por codigo
- comanda, mesa e viagem
- cozinha por rota
- historico, fila offline e sync
- painel ADM para liberar modulos
- onboarding de cliente

## Nichos previstos para homologação

- lanchonete
- hortfruit
- mercado
- padaria
- farmacia em base operacional com homologacao obrigatoria

## Opcionais

- integracao com `lanchonete web`
- integracao com `hortfruit web`
- integracao com `site proprio` do cliente via `food` ou `varejo adapter`
- impressora termica
- leitor bluetooth
- configuracao por perfil operacional

## Implantacao padrao

1. diagnostico do cenario do cliente
2. escolha do preset e dos modulos
3. configuracao de tenant, licenca e usuarios
4. quando houver conector, validar a integração; sem conector, validar catálogo, estoque e vendas locais
5. homologacao operacional
6. liberacao de uso real

## Homologacao minima obrigatoria

- login por perfil
- busca/leitura de item
- operacao principal do nicho
- fechamento ou conclusao do fluxo
- no modo integrado: sincronização, fila e recuperação sem duplicidade
- no modo autônomo: catálogo próprio, entradas, baixas, venda e consistência do saldo após reinício, sem envio externo
- historico e auditoria

## Modalidade para cliente com sistema proprio

- nao adaptar o app para cada cliente
- usar `contrato food` ou `contrato varejo`
- se a API nao encaixar, usar `integration_adapter_template`
- liberar uso real so depois da homologacao

## O que nao prometer sem alinhamento

- uso em qualquer backend sem contrato
- farmácia pesada sem validar lote, validade e fluxo
- publicação em loja sem revisar política, build e homologação
- venda local ou emissão fiscal comprovada pela demonstração ou pelo teste de fila

## Critério de liberação comercial

O teste de laboratório de recuperação de pedido não comprova catálogo, estoque ou venda independente no Android. Apresente o cenário, homologue os fluxos correspondentes e libere só o que foi validado. Registro interno de venda não equivale a documento fiscal.
