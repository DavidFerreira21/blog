---
title: "Como montamos o Hub da plataforma do Contoso Bank"
slug: "contoso-bank-arquitetura-infraestrutura-hub"
description: "Parte 3: arquitetura de infraestrutura do Hub e como organizamos o Terraform da POC."
tags: ["platform-engineering", "aws", "terraform", "gitops"]
categories: ["platform-engineering"]
draft: true
layout: "editorial"
---

> **Parte 3 da série Montando uma Plataforma de Engenharia.** Rascunho de trabalho. A evidência AWS precisa ser revalidada na revisão usada no post.

## Abertura: antes do primeiro pedido

O que precisa existir antes de um time conseguir pedir o primeiro ambiente? No Contoso Bank fictício, mostrar o Hub como a base compartilhada da plataforma. Gancho: o Hub coordena a infraestrutura, mas não é onde a aplicação de Faturas roda.

## Arquitetura e montagem do Hub

- Começar pelo [diagrama do Hub](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/infrastructure/diagrams/infra-hub-aws.svg): conta da Plataforma, VPC, sub-redes, saída, um EKS, state e artefatos. Explicar as fronteiras antes de descrever cada ícone.
- Na [trilha de labs](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/README.md), mostrar os passos iniciais da montagem e o primeiro sync. Separar o bootstrap que precisa existir antes do GitOps do que ele assume depois.
- GitHub guarda os manifests; o Argo CD gerenciado sincroniza a intenção no Hub; o IaC Stack Controller coordena e o Argo Workflows executa. GitHub Actions/GHCR entram na entrega da aplicação, não são outro executor desse provisionamento.
- Mostrar o fluxo de controle e o papel de Pod Identity. Conectividade privada e Grafana são uma ponte para a Spoke/observabilidade, não uma digressão no post do Hub.

## Arquitetura do Terraform

- Abrir a divisão entre configuração, raízes e módulos reutilizáveis. Mostrar `common.yaml` (identidade, conta, ambiente e região) e os YAMLs específicos da Spoke/domínio sem expor valores sensíveis.
- Seguir uma intenção: Git → Argo CD → IaC Stack → Argo Workflows → plano Terraform → política e aprovação → apply. Git aprova a intenção; o plano mostra o impacto.
- Explicar por que state e artefatos têm responsabilidades distintas. Mostrar gestão de state e identidade do executor sem abrir buckets, planos privados ou credenciais.
- Fechar com Bridge (metadados no SSM e referências consumidas via ESO) só o suficiente para preparar o próximo episódio.

## Evidência a levantar antes da publicação

- Render validado do Hub e boot/sync da revisão atual.
- Um exemplo curto de configuração e intenção, com nomes didáticos.
- Plano/aprovação sanitizados. Distinguir histórico AWS, checks offline e o que ainda não foi aceito.
- Encerrar anunciando a definição de domínio e a transição para a Spoke. Não tentar explicar todos os componentes do domínio neste post.
