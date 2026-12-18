---
title: "O que acontece depois que o dev pede um microsserviço?"
slug: "o-que-acontece-depois-que-o-dev-pede-um-microsservico"
date: 2026-12-18
description: "Do código na máquina do dev ao microsserviço em homologação: o que a plataforma prepara e o que a squad ainda precisa validar."
summary: "Um pedido, dois caminhos de infraestrutura e a diferença entre ter a esteira pronta e ter o microsserviço funcionando."
tags: ["golden-path", "experiencia-do-desenvolvedor", "entrega-de-software"]
categories: ["platform-engineering"]
draft: false
layout: editorial
editorialToc: true
cover:
  image: "images/caminho-do-microsservico.jpg"
  alt: "Um caminho conecta a máquina do desenvolvedor aos serviços no ambiente de homologação."
editorialAudio:
  file: "audio/caminho-do-microsservico.mp3"
  title: "Ouça o artigo"
  description: "4 min e 41 s · Narração em português, gerada com IA a partir da minha voz."
  fallback: "Abrir o áudio em MP3"
editorialIntro: |-
  *Montando uma plataforma de engenharia, parte 3*
  
  “Na minha máquina, o microsserviço já roda. Agora, como eu coloco isso em homologação?”
  
  Foi com essa dor que comecei a [parte 1](https://davidferreira.blog/posts/por-que-plataforma-de-engenharia/): o código tá pronto, mas o time ainda precisa descobrir como publicar, quem libera o acesso e onde olhar se der errado. Na [parte 2](https://davidferreira.blog/posts/da-intencao-ao-deploy-arquitetura-da-plataforma/), mostrei a arquitetura da POC. Antes de pôr a mão na massa e começar a montar o laboratório, quero conectar essas peças pelo lado do dev: o que a plataforma entrega quando ele faz o pedido e o que só dá pra validar depois que o código chega ao repositório? Pra isso, vou seguir o mesmo microsserviço Python daquele artigo até a homologação.
  
  Simplifiquei o fluxo da POC pra mostrar uma forma de montar esse caminho. Numa empresa, aprovações, exceções e regras de cada área de negócio podem mudar bastante o percurso.
---
## O código existe. O caminho de entrega, ainda não.

No Contoso Bank, **Faturas é um domínio**. A squad desse domínio tem um microsserviço Python rodando localmente. Ele vai consultar dados no banco, gerar o PDF de uma fatura de cartão de crédito e guardar o arquivo no S3. O pedido à plataforma é pra **colocar o microsserviço em homologação**, não pra gerar a fatura.

Nesse momento, o código ainda tá na máquina do dev. O que a plataforma pode entregar é um repositório preparado com o framework e as bibliotecas padrão da companhia, uma esteira de entrega e as configurações e permissões de que o serviço vai precisar. O time não tem que descobrir sozinho como montar tudo isso. Mas continua responsável por integrar o código e definir o que significa gerar uma fatura corretamente.

## O mesmo pedido pode dar dois trabalhos diferentes

Se o banco e o bucket já existem, o caminho pode reaproveitar os recursos previstos praquele domínio em homologação. A plataforma entrega as referências e configura os acessos. São duas coisas diferentes: **saber o nome do bucket não dá permissão pra gravar nele.**

Se falta o banco, o pedido da squad continua sendo de um microsserviço. O trabalho extra acontece num fluxo de infraestrutura: o Terraform gera o plano, a mudança aguarda aprovação se for necessário e, depois de provisionar, o GitOps Bridge disponibiliza a referência do banco pra entrega seguir. É uma das conexões que mostrei na parte 2. O time não precisa coordenar esse fluxo, mas precisa enxergar se a entrega tá esperando uma aprovação e se tem alguma ação que depende dele.

Provisionar um banco é uma **capacidade interna**. O **Golden Path** é o caminho que a squad usa pra levar o microsserviço da máquina do dev até homologação, com ou sem essa etapa extra.

## Caminho preparado não é aplicação validada

O repositório e a esteira podem estar prontos antes do primeiro commit. Isso significa que o time já tem por onde seguir, não que a API do microsserviço funciona em homologação. A plataforma ainda nem recebeu o código.

Quando a squad envia o código, o CI roda os testes configurados, gera e publica a imagem. O fluxo de deploy usa essa imagem pra entregar o serviço em homologação. Aí sim a squad consegue verificar o que importa: o serviço lê os dados, gera o PDF e grava no bucket certo?

Se o deploy ficou verde, mas o PDF não foi gravado, repetir o deploy pode não resolver nada. Um status como **“serviço publicado, mas sem acesso ao bucket”** já diz onde começar a investigar. É diferente de **“aguardando aprovação da infraestrutura”**. Mostrar “concluído” nos dois casos não ajuda ninguém.

Na parte 4, vou montar o **Hub**, a base de onde a plataforma vai coordenar os pedidos. Depois vem a **Spoke**, onde os serviços vão rodar. Se houver alguma checagem durante a montagem, ela vai ser pequena e restrita à etapa em questão, seja no Hub ou na Spoke. Só depois vou ligar as peças e acompanhar um pedido de ponta a ponta.

E voltando à pergunta do início: o dev ainda é quem escreve o código e valida a fatura. O que ele não precisa mais fazer é descobrir, toda vez, como sair da própria máquina e chegar a um serviço funcionando em homologação. **O valor da plataforma aparece quando o próximo time consegue seguir o mesmo caminho sem ter que inventá-lo de novo.**

**Quer acompanhar a construção?** O [repositório da prova de conceito no GitHub](https://github.com/DavidFerreira21/platform-engineering-poc) já tá público. O laboratório ainda não tá completo: vou evoluir os labs e a documentação conforme os próximos artigos da série saírem.
