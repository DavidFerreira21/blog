---
title: "Como montamos a Spoke do Contoso Bank"
slug: "contoso-bank-arquitetura-infraestrutura-spoke"
description: "Rascunho sobre rede, clusters, capacidade do domínio e consumo pelas aplicações na UAT."
tags: ["platform-engineering", "aws", "terraform", "kubernetes"]
categories: ["platform-engineering"]
draft: true
layout: "editorial"
---

## Retomada rápida

Hub já montado e domínio já definido. Agora separar três camadas: a infraestrutura compartilhada da Spoke, a composição do domínio e a aplicação que consome os recursos.

## A história da montagem

1. **Base da UAT:** IAM, VPC/sub-redes, EKS Management e clusters de workload habilitados, Argo CD local e GitOps Bridge. Usar [diagrama da Spoke](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/infrastructure/diagrams/infra-spoke-uat-aws.svg) e [trilha de labs](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/README.md).
2. **Domínio Faturas:** abrir as [intenções S3](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/20-uat-object-storage.md) e [Aurora](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/labs/21-uat-database.md), mostrar limites de PCI/Non-PCI e as referências publicadas no Bridge. Comparar com a composição de Compras sem repetir VPC e cluster.
3. **Aplicações:** Argo CD local entrega Faturas e Ping nos lugares certos. Mostrar o namespace e a identidade de acesso sem expor state ou credencial.
4. **Evidência:** separar a versão atual de Faturas das raízes genéricas e do banco Non-PCI futuro. Só mostrar recursos/integrações como aceitos com evidência atual. A observabilidade central e o portal merecem demonstrações próprias.

## Próximos desdobramentos

- Uma jornada de infraestrutura funcionando: intenção → plano → aprovação → recurso → consumo.
- Operação: ler os três sinais e explicar onde investigar.
- Experience Layer: mostrar o pedido adicional de S3 no Backstage. Diferenciar prévia de um pedido efetivamente enviado e de um bucket provisionado.
