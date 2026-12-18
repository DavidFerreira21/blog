---
title: "Da intenção ao deploy: como desenhei uma plataforma de engenharia"
slug: "da-intencao-ao-deploy-arquitetura-da-plataforma"
date: 2026-12-17
description: "Como as camadas e os fluxos de GitOps, infraestrutura e GitOps Bridge se conectam numa prova de conceito de plataforma de engenharia."
summary: "Do pedido do desenvolvedor à aplicação no ar: a arquitetura, os três fluxos e o Golden Path que vai validar o laboratório."
tags: ["arquitetura","gitops","golden-path"]
categories: ["platform-engineering"]
draft: false
layout: editorial
editorialToc: true
editorialAudio:
  file: "audio/da-intencao-ao-deploy.mp3"
  title: "Ouça o artigo"
  description: "11 min e 02 s · Narração em português, gerada com IA a partir da minha voz."
  fallback: "Abrir o áudio em MP3"
images: ["images/engineering-platform-architecture/architecture.jpg"]
cover:
  image: "images/engineering-platform-architecture/architecture.jpg"
  alt: "Diagrama geral da plataforma de engenharia: camada de experiência, planos, ambientes de execução e observabilidade."
editorialIntro: |-
  *Montando uma Plataforma de Engenharia, parte 2*
  
  Subir um microsserviço não termina quando o deploy fica verde. Ele precisa acessar as dependências certas, respeitar os controles do ambiente e dar sinais de que está funcionando. Se algo falhar, o time precisa saber onde parou.
  
  Foi desse problema que eu parti. Nesta série, uso uma **prova de conceito (POC)** pra testar, em laboratório, conceitos de engenharia de plataforma, decisões de arquitetura e ferramentas.
---
*Topologia-alvo do laboratório. [Abrir o diagrama em tamanho completo](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/arquitetura%20Plataform.png).*

> **Nota sobre o áudio:** a narração ainda reflete o desenho anterior. A entrega atual do Lab 22 está descrita no texto atualizado abaixo.

## A arquitetura começa pelo problema

O laboratório simula o Contoso Bank, um banco fictício com vários microsserviços. Alguns precisam de banco de dados, outros guardam arquivos, e todos precisam de um jeito de publicar mudanças e acompanhar o que está rodando.

Tratar a **plataforma como produto** muda a primeira pergunta. Em vez de “qual ferramenta vamos instalar?”, eu começo por “o que o time precisa entregar e o que ainda tem de descobrir sozinho?”. O dev precisa saber quais dependências a aplicação usa e como o código se conecta a elas. Ele não precisa redescobrir, a cada serviço, como pedir acesso, onde publicar a imagem ou quem acionar quando a entrega para. É essa parte da **carga cognitiva** que a plataforma pode reduzir. Se você chegou direto aqui, o [primeiro artigo explica por que isso importa mesmo quando seu time já entrega software](/posts/por-que-plataforma-de-engenharia/).

## Por que separar a arquitetura em camadas?

Pra mim, o valor dessa divisão está na passagem de uma camada pra outra: **onde a responsabilidade começa, onde termina e o que precisa entregar pra próxima**.

Se o banco não foi criado, o problema está no provisionamento. Se o banco existe, mas a aplicação não consegue acessá-lo, a investigação é outra. Quando a fronteira e o status de cada etapa estão claros, cada time consegue atuar na sua parte sem precisar investigar o fluxo inteiro. E, se o provisionamento parar, dá pra projetar o sistema pra que pedidos novos esperem sem derrubar aplicações que já estão no ar.

Usei a [arquitetura em planos do OpenChoreo](https://openchoreo.dev/blog/platforms-dont-win-ecosystems-do/) como referência pra organizar essa divisão:

| Camada | Responsabilidade no laboratório |
|---|---|
| **Experience Layer** | É onde o dev declara o que precisa e acompanha o pedido. O portal é a interface prevista; o YAML permite mostrar o contrato sem depender da tela. |
| **Control Plane** | Recebe a intenção na API do Kubernetes e acompanha o estado do pedido. |
| **Workflow Plane** | Executa tarefas com começo e fim, como gerar um plano Terraform, passar pelos controles e aplicar a mudança. Na entrega da aplicação, o fluxo de CI roda testes, constrói e publica a imagem. |
| **Data Plane** | É onde os microsserviços e suas dependências são usados em execução. |
| **Observability Plane** | Reúne métricas, logs e traces pra mostrar como a aplicação se comporta depois do deploy. |

Essas são **fronteiras lógicas de responsabilidade**. Duas camadas podem compartilhar um cluster. Separar fisicamente é uma decisão de isolamento, não uma exigência do modelo.

## Onde cada parte roda?

Na **conta central da plataforma**, o desenho prevê um único cluster EKS: o **Hub**. É ali que ficam o plano de controle da plataforma e os workflows de infraestrutura.

Homologação (UAT) e produção (PROD) têm contas separadas no desenho-alvo. Cada conta de ambiente é uma **Spoke** e segue o mesmo modelo, com três clusters EKS:

- **Management:** roda o Argo CD local e concentra a coleta de logs e traces do ambiente.
- **PCI:** recebe as aplicações sujeitas aos controles de segurança de cartões.
- **Non-PCI:** recebe as aplicações fora desse escopo.

A trilha prática começa em homologação (UAT).

## API-first: o contrato vem antes do portal

Antes de construir o portal, preciso definir o que o time pode pedir, quem pode pedir e como acompanhar o resultado. É isso que chamo de **API-first** aqui. Escolhi a [API do Kubernetes](https://kubernetes.io/docs/reference/kubernetes-api/) porque o lab usa EKS e posso reaproveitar a autenticação e a [autorização via RBAC](https://kubernetes.io/docs/reference/access-authn-authz/controlling-access/), em vez de implementar essas peças numa API própria.

O Kubernetes também permite criar tipos de recurso. Uma **CRD** define o tipo; um **CR** é um objeto daquele tipo. No laboratório, por exemplo, `IaCStack` define o formato de um pedido de infraestrutura. Cada pedido preenchido é um CR. A [aula de CRDs do Kubernetes Visual Guide](https://github.com/DavidFerreira21/kubernetes-visual-guide/blob/main/trilhas/03-arquitetura/crds-custom-resources/README.md) mostra essa diferença na prática.

## Três fluxos que conectam essas camadas

### 1. GitOps: da intenção aos objetos no Kubernetes

No [Lab 22](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/22-uat-faturas.md), a configuração da aplicação fica no Git: os charts Helm descrevem os recursos e os valores definem como cada serviço vai rodar. O **Argo CD local**, no Management da Spoke, lê o Git, renderiza o chart e aplica os objetos no cluster autorizado. Helm monta os manifests; **quem faz o deploy e reconcilia é o Argo CD**. Nem a squad nem o Hub precisam acessar diretamente as APIs dos clusters PCI e Não-PCI pra publicar. O namespace e os controles compartilhados ficam no onboarding. [Princípios do GitOps](https://opengitops.dev/#gitops-principles).

![O GitOps sincroniza pedidos a partir do Git; o Argo CD aplica a intenção no destino autorizado.](/images/engineering-platform-architecture/gitops-flow.webp)

*O diagrama mostra o Argo CD local entregando as aplicações nos clusters autorizados. No Lab 22, os manifests de aplicação são renderizados a partir dos charts Helm. [Abrir diagrama em tamanho completo](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/gitops-flow.png).*

### 2. Infraestrutura: do plano à AWS

Rede, EKS, banco e bucket ficam com o **Terraform**. O [IaC Stack](https://iacstack.io/) é um controller Kubernetes escrito em Go que orquestra execuções de Terraform e OpenTofu. No lab, ele acompanha o pedido e aciona o Argo Workflows. O Terraform gera o plano, as políticas avaliam a mudança e, quando precisa de aprovação, o fluxo espera antes de aplicar.

**Nesta POC, escolhi Terraform com IaC Stack como padrão pro provisionamento da AWS.** Primeiro, queria validar o controller na prática: receber um pedido na API do Kubernetes, disparar o workflow e acompanhar o plano e a aprovação até o resultado. Segundo, no cenário fictício do Contoso Bank, parti da ideia de que a empresa já tinha módulos Terraform e um processo de revisão de planos. Não fazia sentido reescrever esse provisionamento todo só pra experimentar uma nova forma de pedir infraestrutura. A mudança que eu queria testar era como o time faz o pedido e acompanha a entrega, não trocar o motor que já cria os recursos.

A separação ficou assim: **IaC Stack orquestra o Terraform pra entregar a infraestrutura AWS; Helm e Argo CD local entregam a aplicação no Kubernetes.** Mais pra frente, quero avaliar a migração de algumas capacidades pro Crossplane, onde ele simplificar o contrato ou a reconciliação. Não é uma troca geral de Terraform nem uma dependência do Lab 22.

![O IaC Stack acompanha a intenção de infraestrutura, e o Argo Workflows executa o plano, a aplicação de políticas e o Terraform.](/images/engineering-platform-architecture/iacstack-flow.webp)

*Do pedido declarado até a execução governada do Terraform na AWS. [Abrir diagrama em tamanho completo](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/iacstack-flow.png).*

### 3. GitOps Bridge: da infraestrutura à aplicação

O Terraform criou o banco. Como a aplicação sabe o endereço dele?

O **GitOps Bridge** é um padrão arquitetural pra passar informações do provisionamento pra entrega via GitOps. Num [exemplo da AWS com EKS e Argo CD](https://aws.amazon.com/blogs/containers/blue-green-or-canary-amazon-eks-clusters-migration-for-stateless-argocd-workloads/), o Terraform entrega metadados que o Argo CD usa pra configurar a instalação. O [projeto GitOps Bridge](https://github.com/gitops-bridge-dev/gitops-bridge) documenta o padrão.

Na nossa POC, a implementação é diferente: o Terraform publica referências não secretas, como o endereço do banco e o nome do bucket, no AWS Systems Manager Parameter Store. O External Secrets Operator disponibiliza esses dados no Kubernetes. Assim, a aplicação recebe o que precisa sem ler o state do Terraform.

![O GitOps Bridge leva referências publicadas pelo Terraform no Parameter Store ao Kubernetes por meio do External Secrets Operator.](/images/engineering-platform-architecture/gitops-bridge-flow.webp)

*Da saída do Terraform até o consumo das referências no Kubernetes. [Abrir diagrama em tamanho completo](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/gitops-bridge-flow.png).*

## Como vamos observar o que está rodando

Deploy concluído não prova que a aplicação está saudável. No desenho da POC, cada cluster da Spoke tem um **OpenTelemetry Collector**, mas os sinais não precisam seguir todos pelo mesmo caminho:

- **Métricas** vão direto pro **Amazon Managed Service for Prometheus (AMP)** do ambiente. Assim, a gente não precisa manter um servidor Prometheus em cada cluster, e uma falha no gateway de logs e traces não interrompe esse caminho enquanto os coletores locais continuam funcionando.
- **Logs e traces** passam por um **OpenTelemetry Gateway** no cluster de Management. Ele encaminha logs pro **Loki** e traces pro **Tempo**. Os dois rodam no Management e guardam seus dados no S3 do próprio ambiente.
- **Consulta** fica centralizada no desenho-alvo. O **Grafana** no Hub consulta o AMP pra métricas. Pra logs e traces, a ideia é acessar as APIs de leitura de Loki e Tempo via **PrivateLink**, sem abrir a ingestão pro Hub.

[![Fluxo de observabilidade: coletores por cluster da Spoke, métricas direto pro AMP, logs e traces via Gateway e consulta central pelo Grafana.](/images/engineering-platform-architecture/observability-flow.webp)](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/observability-flow.png)

*A validação começa em UAT: primeiro uma métrica do Argo CD no AMP, um log no Loki e um trace no Tempo. A consulta central pelo Grafana vem depois. [Fluxo e critérios de aceite na documentação da POC](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/flows/observability.md).*

## O que vamos construir nos próximos artigos

Vou detalhar a construção do laboratório etapa por etapa: montar a base da plataforma, ligar a API aos fluxos de execução, preparar homologação, publicar a aplicação e acompanhar o que está rodando. Em cada artigo, a ideia é mostrar tanto como montar a peça quanto o que ela precisa entregar pra próxima.

## O teste final: validar o Golden Path

Só vou considerar o laboratório validado de ponta a ponta quando a gente conseguir percorrer um **Golden Path** completo. O dev declara que quer um microsserviço Python, usando o framework padrão da companhia, com acesso a um banco e a um bucket S3. Ele continua responsável por saber do que o serviço precisa e por escrever o código que usa essas dependências. O que ele não precisa montar do zero é o caminho pra publicar, configurar acesso e acompanhar a entrega.

1. **Experience Layer:** o dev declara o microsserviço e as dependências. O pedido fica registrado no Git.
2. **Control Plane:** se o serviço precisa de infraestrutura nova, o pedido de infraestrutura chega ao Hub como um `IaCStack` e seu estado fica disponível pra acompanhamento.
3. **Workflow Plane:** o CI testa o código, constrói e publica a imagem. Se houver pedido de infraestrutura, o IaC Stack coordena a execução do Terraform, com revisão do plano e aprovação quando exigida.
4. **GitOps Bridge e Data Plane:** o Bridge disponibiliza as referências da infraestrutura. Com a versão da imagem declarada no Git, o Argo CD local renderiza o chart Helm e sincroniza o microsserviço no cluster de destino.
5. **Observability Plane:** o time verifica se o serviço está saudável e tem sinais pra investigar quando algo não funciona.

O teste é simples de enunciar: **o dev conseguiu declarar o que queria, acompanhar a entrega e receber um microsserviço funcional sem montar cada etapa na mão?** Se ainda precisa correr atrás de três times pra descobrir onde o pedido parou, a arquitetura pode estar bem desenhada, mas o caminho ainda precisa melhorar.

Essas são escolhas desta POC, não uma receita única. No próximo artigo, vou detalhar os padrões que conectam as camadas. Depois, a série entra na prática e monta o laboratório por etapas, até chegar nesse teste final. Os [fundamentos de Engenharia de Plataforma que servem de referência pra POC](https://github.com/DavidFerreira21/platform-engineering-poc/tree/main/docs/fundamentos) já estão no repositório.
