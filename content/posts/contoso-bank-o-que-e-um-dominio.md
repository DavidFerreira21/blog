---
title: "O que é um domínio na plataforma do Contoso Bank?"
slug: "contoso-bank-o-que-e-um-dominio"
description: "Rascunho de transição entre a montagem do Hub e a infraestrutura da Spoke."
tags: ["platform-engineering", "terraform", "golden-path"]
categories: ["platform-engineering"]
draft: true
layout: "editorial"
---

## Abertura

No episódio anterior montamos o Hub. Agora cabe distinguir o ambiente que a plataforma prepara uma vez do conjunto de recursos que muda de domínio para domínio. Faturas e Compras são exemplos de áreas de negócio dentro da mesma entidade e UAT.

## O contrato a explicar

- Um domínio tem identidade `entidade / ambiente / domínio`, time dono e partes **PCI** e **Non-PCI**. Não chamar essas partes de zonas: as AZs são outro conceito.
- Em cada parte habilitada: namespace no EKS correspondente, S3 privado e banco lógico Aurora PostgreSQL. Banco dedicado é uma capacidade adicional. Observabilidade é compartilhada onde permitido, com identificação de domínio; labels não substituem permissão.
- Mostrar os dois níveis de configuração: capacidades da Spoke e flags versionadas por domínio/ambiente. Management obrigatório. Um domínio só pede o que o ambiente suporta; desligar uma flag não remove infraestrutura sem fluxo explícito.
- Comparar as referências lógicas para banco padrão, bucket padrão e bucket exclusivo. Uma aplicação nova não precisa recriar a VPC, os clusters ou o pacote do domínio.
- Usar [`make domain-plan`](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/domain-plan.md) só como prévia, com dois exemplos. A [definição do domínio na POC](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/experience-domains.md) é a referência, e o que está desenhado como alvo não deve ser narrado como provisionado.

## Encaixe na série

Pode ser um interlúdio próprio ou a abertura do post da Spoke. O detalhamento de composição, política de aprovação e self-service do Backstage pode ficar para depois; basta o leitor entrar na Spoke entendendo domínio, ambiente e aplicação.
