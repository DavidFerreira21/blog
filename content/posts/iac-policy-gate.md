---
title: "Você consegue garantir que toda a infraestrutura provisionada com Terraform segue as regras da sua empresa?"
slug: "iac-policy-gate"
date: 2026-12-18T22:47:57-03:00
description: "Conheça o IaC Policy Gate: uma CLI em Go com OPA embutido para centralizar políticas e avaliar planos de Terraform e OpenTofu antes do apply."
summary: "Módulos homologados, recursos declarados direto e decisões por ambiente: como centralizar as regras sem trocar de esteira."
tags: ["terraform", "opentofu", "opa", "policy-as-code"]
categories: ["governanca", "projetos"]
draft: false
layout: editorial
editorialToc: true
editorialCoverImage: "images/iac-policy-gate/capa-horizontal.webp"
editorialAudio:
  file: "audio/iac-policy-gate.mp3"
  title: "Ouça o artigo"
  description: "5 min e 7 s · Narração em português."
  fallback: "Abrir o áudio em MP3"
images: ["images/iac-policy-gate/capa.webp"]
cover:
  image: "images/iac-policy-gate/capa.webp"
  alt: "IaC Policy Gate: governança centralizada na sua esteira de IaC, do plano em JSON à decisão de deploy."
editorialIntro: |-
  Você verifica os padrões de segurança e compliance **antes do apply**, ou só descobre o que ficou fora das regras depois que o recurso foi criado?

  O módulo vem de uma fonte homologada? Os mesmos controles valem quando alguém declara um recurso direto no Terraform? E, se uma regra mudar, dá pra atualizá-la num lugar só em vez de editar cada esteira?

  Foi pra responder a essas perguntas que criei o **IaC Policy Gate**, uma ferramenta aberta, desenvolvida em Go com o Open Policy Agent (OPA) embutido. Ela dá à organização um jeito de **gerenciar políticas de forma centralizada** e avaliar planos de Terraform e OpenTofu nas esteiras que ela já usa.
---

## 1. Verificar o que vai ser provisionado

Um módulo homologado ajuda a entregar infraestrutura no padrão da empresa. Mas ele não controla o restante da stack. Alguém pode usar o módulo certo num trecho do código e declarar um recurso direto em outro. Também pode chamar um módulo de uma fonte que a organização não aprovou.

No exemplo do [Quickstart](https://policygate.iacstack.io/pt/quickstart/), um security group aparece no plano com entrada aberta a `0.0.0.0/0` numa porta TCP de alto risco. O mesmo plano gera dois achados: um pela exposição de rede, outro porque o recurso foi declarado na raiz, fora do módulo exigido no exemplo. A primeira regra vale mesmo quando a abertura vem de um módulo; a segunda verifica como o recurso foi declarado. São controles diferentes.

Dá pra usar a mesma abordagem para conferir a origem e a versão declarada de módulos, exigir tags e verificar outros padrões de provisionamento. O gate avalia o que a organização escreveu em política e o que o plano permite verificar. Valor desconhecido não é evidência de conformidade, e checar o plano não substitui monitorar o que já está em execução.

## 2. Centralizar as políticas, não a execução

Se a mesma regra vira um `if` no GitHub Actions, outro no Argo Workflows e um script em cada projeto, mudar o padrão da empresa vira uma fila de PRs. Prefiro versionar as regras em um repositório de governança e deixar cada esteira consumir uma revisão explícita.

As regras são escritas em **Rego**. Um **perfil** seleciona quais delas serão executadas: desenvolvimento e PCI podem compartilhar uma base sem ter exatamente as mesmas exigências. Você pode começar pelo [pacote AWS FSBP](https://policygate.iacstack.io/pt/aws/), que mapeia checagens de plano a controles do AWS Security Hub Foundational Security Best Practices, e acrescentar suas [próprias regras e perfis](https://policygate.iacstack.io/pt/guides/). A lista de módulos homologados, por exemplo, é uma regra da sua organização, não do pacote AWS.

No CI, o runner faz checkout do repositório de políticas e passa o caminho local ao binário. O OPA roda ali mesmo, sem servidor separado. Centralizar não significa forçar todos os times a usar a mesma ferramenta de CI nem fazer toda esteira consumir automaticamente a última revisão.

## 3. Decidir com contexto e deixar a esteira agir

O [fluxo](https://policygate.iacstack.io/pt/product/#architecture) é: **plano em JSON → avaliação das regras → relatório de achados → decisão de deploy, se configurada → ação da esteira**.

O relatório mostra qual regra encontrou o problema, em qual recurso e por quê. Uma recomendação como `warn` não é uma autorização de deploy. A organização pode escrever também uma **política de deploy em Rego**, no mesmo repositório central, para combinar os achados com dados como ambiente e operação. É ela quem define o que gera cada resultado; o perfil seleciona as checagens, não decide sozinho se pode aplicar.

| A política retorna | A esteira pode |
| --- | --- |
| `Allow` | Seguir com os demais controles já previstos. |
| `RequireApproval` | Pausar para revisão humana. |
| `Deny` | Encerrar o fluxo antes do apply. |

Por exemplo, a sua política pode deixar seguir uma alteração de baixo risco em homologação e exigir revisão para a mesma proposta em produção. O ambiente precisa vir do alvo resolvido pela esteira. Se a decisão é obrigatória, erro de avaliação ou decisão ausente não libera o apply. E, quando houver aprovação, ela deve valer para o **mesmo plano salvo** que vai ser aplicado.

## Como experimentar

Na [versão v1.1.0](https://github.com/iacstack/iac-policy-gate/releases/tag/v1.1.0), dá pra baixar o binário para Linux e seguir o Quickstart com um plano sintético, sem criar recursos na AWS. Depois, experimente uma política sua e veja [como integrar a decisão ao CI](https://policygate.iacstack.io/pt/pipelines/).

O gate funciona sozinho e combina com o [IaC Stack](https://iacstack.io/): o IaC Stack coordena a execução da infraestrutura; o Policy Gate avalia a mudança proposta e devolve a decisão para o workflow agir. Estou documentando uma [POC de engenharia de plataforma](https://github.com/DavidFerreira21/platform-engineering-poc) e vou mostrar os dois funcionando juntos na prática.

Se amanhã mudar uma regra de segurança ou aprovação, quantas esteiras da sua organização você vai ter que editar?
