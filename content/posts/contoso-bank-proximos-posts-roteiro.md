---
title: "Contoso Bank — próximos posts (roteiro editorial)"
slug: "contoso-bank-proximos-posts-roteiro"
description: "Rascunho de organização da sequência de infraestrutura e experiência."
categories: ["platform-engineering"]
draft: true
---

1. **Terceiro post — Arquitetura de infraestrutura / montagem do Hub.** Mostrar conta, rede, EKS, serviços centrais, fronteiras do GitOps e a arquitetura do nosso Terraform. Rascunho: `contoso-bank-arquitetura-infraestrutura-hub.md`.
2. **O que é um domínio.** Explicar o mínimo que prepara o leitor para a Spoke e guardar os detalhes para depois. Pode ser interlúdio ou abertura da Spoke. Rascunho: `contoso-bank-o-que-e-um-dominio.md`.
3. **Arquitetura da Spoke / Contoso Bank UAT.** Infra compartilhada → domínio → aplicações. Rascunho: `contoso-bank-arquitetura-infraestrutura-spoke.md`.
4. **Infraestrutura funcionando e troubleshooting.** Demonstrar o caminho real a partir do Git com validações verificáveis e dados sanitizados.
5. **Experience Layer.** Retomar os mesmos contratos no Backstage e distinguir prévia de provisão real. Não colocar o portal como gateway obrigatório.

**Antes de publicar:** conferir a revisão e o aceite de cada etapa. Não confundir preview, teste offline/Kind e execução AWS. Não incluir state, credenciais, IDs de conta ou conteúdo privado nos vídeos.
