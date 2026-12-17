---
title: "From intent to deployment: how I designed an engineering platform"
slug: "from-intent-to-deploy-platform-architecture"
date: 2026-12-17
description: "How the layers and flows for GitOps, infrastructure, and GitOps Bridge fit together in an engineering platform proof of concept."
summary: "From a developer request to a running application: the architecture, its three flows, and the Golden Path that will validate the lab."
tags: ["architecture","gitops","golden-path"]
categories: ["platform-engineering"]
draft: false
layout: editorial
images: ["images/engineering-platform-architecture/architecture.jpg"]
cover:
  image: "images/engineering-platform-architecture/architecture.jpg"
  alt: "Engineering platform overview showing the experience layer, planes, workload environments, and observability."
editorialIntro: |-
  *Building an Engineering Platform, Part 2*
  
  Shipping a microservice takes more than getting a green deployment. The service has to reach the right dependencies, respect the environment’s controls, and show that it’s working. If something goes wrong, the team needs to know where the delivery stopped.
  
  That’s the problem I started with. This is a **proof of concept (PoC)**: a lab for testing architectural decisions, not a production platform. Picking the tools came later.
---
*The target architecture for the lab. Hands-on work begins in UAT; production (PROD) is a planned destination. The reference diagram does not yet show the Crossplane microservice API. [Open the full-size diagram](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/arquitetura%20Plataform.png).*

## Where does each part run?

The **central platform account** has one EKS cluster in the design: the **Hub**. It hosts the platform control plane and the infrastructure workflows.

UAT and production (PROD) have separate AWS accounts in the target architecture. Each environment account is a **Spoke** and follows the same model, with three EKS clusters:

- **Management:** runs the local Argo CD instance and centralizes log and trace collection for the environment.
- **PCI:** runs applications subject to payment card security controls.
- **Non-PCI:** runs applications outside that scope.

The lab starts in UAT. Production is shown as a planned environment, not one that the proof of concept has already deployed or validated.

## Architecture starts with the problem

The lab simulates Contoso Bank, a fictional bank with several microservices. Some need a database, others store files, and all of them need a way to ship changes and see what’s running.

Treating **the platform as a product** changes the first question. Instead of asking “what tool should we install?”, I start by asking “what does the team need to deliver, and what are they still figuring out on their own?” Developers need to understand what their application depends on and how their code connects to those dependencies. They shouldn’t have to rediscover who grants access, where to publish an image, or who to call when a delivery stalls every time they build a service. That’s the part of the **cognitive load** the platform can reduce. If you’re joining the series here, the [first article explains why that matters even if your team already ships software](/en/posts/why-you-need-an-engineering-platform/).

## Why split the architecture into layers?

For me, the value of this split is in the handoff: **where each responsibility starts, where it ends, and what it has to pass to the next layer**.

If the database was never created, that’s a provisioning problem. If the database exists but the application can’t reach it, you investigate something else. When each stage has a clear boundary and a visible status, teams can work on their part without having to trace the whole delivery. You can also design the system so new requests wait when provisioning is down, while applications that are already running stay up.

I used [OpenChoreo’s plane-based architecture](https://openchoreo.dev/blog/platforms-dont-win-ecosystems-do/) as a reference for organizing those responsibilities:

| Layer | Responsibility in the lab |
|---|---|
| **Experience Layer** | Where developers describe what they need and track the request. The portal is the planned interface; YAML lets us show the contract without it. |
| **Control Plane** | Receives intent through the Kubernetes API and tracks the request’s status. |
| **Workflow Plane** | Runs tasks with a beginning and an end, such as producing a Terraform plan, checking it against policy, and applying the change. For application delivery, CI runs tests, builds the image, and publishes it. |
| **Data Plane** | Where microservices run and where they use their dependencies. |
| **Observability Plane** | Brings together metrics, logs, and traces so teams can see how the application behaves after deployment. |

These are **logical boundaries of responsibility**. Two layers can share a cluster. Separating them physically is an isolation decision, not a requirement of the model.

## API-first: the contract comes before the portal

Before building the portal, I need to define what a team can request, who can request it, and how they track the result. That’s what I mean by **API-first** here. The lab runs on EKS, so I chose the [Kubernetes API](https://kubernetes.io/docs/reference/kubernetes-api/): I can reuse its authentication and [RBAC authorization](https://kubernetes.io/docs/reference/access-authn-authz/controlling-access/) rather than implementing both in a separate API.

Kubernetes also lets us define resource types. A **CRD** defines the type; a **CR** is an object of that type. It’s the difference between defining what a microservice request can contain and submitting an actual request. The [CRD lesson in the Kubernetes Visual Guide](https://github.com/DavidFerreira21/kubernetes-visual-guide/blob/main/trilhas/03-arquitetura/crds-custom-resources/README.md) shows how this works in practice.

## Three flows that connect these layers

### 1. GitOps: from intent to Kubernetes objects

We declare the request in Git and track its changes there. Argo CD syncs that intent with Kubernetes. [Lab 22](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/architecture.md) uses Kustomize and Argo CD to deliver the manifests directly. In the target architecture, the local Argo CD will sync the microservice request, and [Crossplane](https://docs.crossplane.io/latest/composition/composite-resources/) will create and maintain the application’s objects, such as the `Deployment` and `Service`. The namespace and shared controls are set up during onboarding. That gives each object one owner. See the [GitOps principles](https://opengitops.dev/#gitops-principles).

![GitOps syncs declared requests from Git; Argo CD applies intent in the authorized destination.](/images/engineering-platform-architecture/gitops-flow.webp)

*The diagram shows today’s Argo CD delivery path. The Crossplane microservice API is the planned next step described above. [Open the full-size diagram](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/gitops-flow.png).*

### 2. Infrastructure: from the plan to AWS

**Terraform** owns the network, EKS, the database, and the bucket. [IaC Stack](https://iacstack.io/) is a Kubernetes controller written in Go that orchestrates Terraform and OpenTofu runs. In the lab, it tracks the request and starts Argo Workflows. Terraform generates a plan, policies check the change, and the workflow waits for approval when required before applying it.

I kept Terraform so I could reuse the modules and the existing plan review process. Crossplane owns application resources **inside Kubernetes**. Terraform owns the AWS infrastructure.

![IaC Stack tracks infrastructure intent, while Argo Workflows runs the plan, policy checks, and Terraform.](/images/engineering-platform-architecture/iacstack-flow.webp)

*From a declared request to a governed Terraform run on AWS. [Open the full-size diagram](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/iacstack-flow.png).*

### 3. GitOps Bridge: from infrastructure to the application

Terraform created a database. How does the application find its address?

The **GitOps Bridge** is an architectural pattern for passing information from provisioning to GitOps delivery. In [an AWS example with EKS and Argo CD](https://aws.amazon.com/blogs/containers/blue-green-or-canary-amazon-eks-clusters-migration-for-stateless-argocd-workloads/), Terraform provides metadata that Argo CD uses to configure the installation. The [GitOps Bridge project](https://github.com/gitops-bridge-dev/gitops-bridge) documents the pattern.

Our implementation is different. Terraform publishes non-secret references such as the database endpoint and the bucket name to AWS Systems Manager Parameter Store. External Secrets Operator makes those values available in Kubernetes. The application gets what it needs without reading Terraform state.

![GitOps Bridge passes Terraform references from Parameter Store to Kubernetes through External Secrets Operator.](/images/engineering-platform-architecture/gitops-bridge-flow.webp)

*From Terraform output to the references consumed in Kubernetes. [Open the full-size diagram](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/gitops-bridge-flow.png).*

## How we’ll observe what’s running

A completed deployment doesn’t prove the application is healthy. In the POC design, each cluster has an **OpenTelemetry Collector**, but the signals don’t all have to take the same path:

- **Metrics** go straight to the environment’s **Amazon Managed Service for Prometheus (AMP)**. We don’t have to run a Prometheus server in every cluster, and a failure in the log and trace gateway doesn’t interrupt this path as long as the local collectors are still running.
- **Logs and traces** go through an **OpenTelemetry Gateway** in the management cluster. It routes logs to **Loki** and traces to **Tempo**. Both run in the management cluster and store their data in the environment’s own S3 storage.
- **Queries** are centralized in the target design. **Grafana** in the hub queries AMP for metrics. For logs and traces, the plan is to reach Loki and Tempo’s read APIs over **PrivateLink**, without exposing ingestion to the hub.

[![Observability flow: collectors in each cluster, metrics sent directly to AMP, logs and traces routed through a gateway, and centralized queries in Grafana.](/images/engineering-platform-architecture/observability-flow.webp)](https://github.com/DavidFerreira21/platform-engineering-poc/blob/addd40a96bf45f1a091a1fbfce0333d2f20a4a59/docs/flows/observability-flow.png)

*Validation starts in UAT: first an Argo CD metric in AMP, a log in Loki, and a trace in Tempo. Centralized queries in Grafana come later. [Observability flow and acceptance criteria in the POC documentation](https://github.com/DavidFerreira21/platform-engineering-poc/blob/main/docs/flows/observability.md).*

## What we’ll build in the next articles

I’ll walk through the lab step by step: setting up the platform foundation, connecting the API to execution workflows, preparing the UAT environment, deploying the application, and observing what’s running. In each article, I’ll show how to build that part and what it needs to hand off to the next.

## The final test: validating the Golden Path

I’ll only consider the lab validated end to end once we can complete a full **Golden Path**. A developer requests a Python microservice built with the company’s standard framework, with access to a database and an S3 bucket. They still need to know what the service depends on and write the code that uses those dependencies. What they don’t need to build from scratch is the path for deploying it, setting up access, and tracking delivery.

1. **Experience Layer:** the developer declares the microservice and its dependencies. The request is recorded in Git.
2. **Control Plane:** Argo CD syncs the intent with the Kubernetes API. The request’s status is available to track.
3. **Workflow Plane:** CI tests the code, builds the image, and publishes it. Any missing AWS infrastructure goes through a separate request governed by IaC Stack and Terraform, including the required approvals.
4. **GitOps Bridge and Data Plane:** the bridge makes the infrastructure references available. Crossplane prepares the application’s Kubernetes resources according to the platform’s standard, and the microservice runs in the target environment.
5. **Observability Plane:** the team checks whether the service is healthy and has signals to investigate when something isn’t working.

The test is easy to state: **could the developer describe what they wanted, track delivery, and get a working microservice without having to assemble each step by hand?** If they still have to chase three teams to find out where the request got stuck, the architecture may look good, but the path still needs work.

These are choices for this proof of concept, not a universal recipe. In the next article, I’ll go deeper into the patterns that connect the layers. Then the series moves into practice and builds the lab in stages, all the way to that final test. The [platform engineering fundamentals behind the lab](https://github.com/DavidFerreira21/platform-engineering-poc/tree/main/docs/fundamentos) are already in the repository.
