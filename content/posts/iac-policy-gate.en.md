---
title: "Can you guarantee that all infrastructure provisioned with Terraform follows your organization's rules?"
slug: "iac-policy-gate"
date: 2026-12-18T22:47:57-03:00
description: "Meet IaC Policy Gate, a Go CLI with embedded OPA that centralizes policy management and evaluates Terraform and OpenTofu plans before apply."
summary: "Approved modules, directly declared resources, and environment-specific decisions: how to centralize policy without replacing your pipelines."
tags: ["terraform", "opentofu", "opa", "policy-as-code"]
categories: ["governanca", "projetos"]
draft: false
layout: editorial
editorialToc: true
editorialCoverImage: "images/iac-policy-gate/cover-wide-en.webp"
images: ["images/iac-policy-gate/cover-square-en.webp"]
cover:
  image: "images/iac-policy-gate/cover-square-en.webp"
  alt: "IaC Policy Gate: centralized governance for your IaC pipeline, from a JSON plan to a deployment decision."
editorialIntro: |-
  Do you check security and compliance standards **before apply**, or find out what fell outside the rules after the resource was created?

  Did the module come from an approved source? Do the same controls apply when someone declares a resource directly in Terraform? And when a rule changes, can you update it in one place rather than edit every pipeline?

  I built **IaC Policy Gate** to answer those questions. It's an open tool written in Go with Open Policy Agent (OPA) embedded. It gives organizations a way to **manage policies centrally** and evaluate Terraform and OpenTofu plans in the pipelines they already use.
---

## 1. Check what will be provisioned

Approved modules help teams provision infrastructure to company standards, but they don't control the rest of the stack. Someone can use the right module in one place and declare a resource directly somewhere else. They can also call an unapproved external module.

In the [Quickstart](https://policygate.iacstack.io/quickstart/), a planned security group allows ingress from `0.0.0.0/0` on a high-risk TCP port. The plan produces two findings: one for network exposure and another because the security group was declared as a root resource rather than through the module required in the example. The first check can flag exposure even when it originates inside a module. The second checks how the resource was declared.

You can apply the same approach to declared module sources and versions, required tags, and other provisioning standards. The gate checks the policies you wrote against the information in the plan. An unknown value isn't evidence of compliance, and plan checks don't replace monitoring running infrastructure.

## 2. Centralize policies, not execution

If the same rule lives in a GitHub Actions condition, an Argo Workflows condition, and scripts in individual projects, changing a company standard means opening several pull requests. I prefer to version rules in a governance repository and let each pipeline consume an explicit revision.

Rules are written in **Rego**. A **profile** selects which checks run, so development and PCI can share a baseline without having identical requirements. Start with the [AWS FSBP pack](https://policygate.iacstack.io/aws/), which maps plan checks to AWS Security Hub Foundational Security Best Practices controls, and add [your own rules and profiles](https://policygate.iacstack.io/guides/). Your approved module list is an organizational rule, not part of the AWS pack.

In CI, the runner checks out the policy repository and passes its local path to the binary. OPA runs locally without a separate server. Central management doesn't require every team to use the same CI tool or pick up every policy revision at once.

## 3. Make a decision with context and let the pipeline act

The [flow](https://policygate.iacstack.io/product/#architecture) is: **JSON plan → policy evaluation → findings report → optional deployment decision → pipeline action**.

The report shows which rule found an issue, on which resource, and why. An advisory recommendation such as `warn` doesn't authorize a deployment. Your organization can also write a **Rego deployment policy**, versioned in the same repository, to combine the findings with context such as the target environment and operation. You define the criteria for each decision. The profile selects the checks; it doesn't authorize the apply.

| Policy decision | Pipeline action |
| --- | --- |
| `Allow` | Continue through the remaining controls. |
| `RequireApproval` | Pause for human review. |
| `Deny` | Stop before apply. |

Your policy might let a low-risk change proceed in staging and require a review for the same proposed change in production. The environment should come from the target the pipeline resolves. When a decision is required, an evaluation error or missing decision must not authorize apply. If a review is required, approval should apply to the **exact saved plan** that will run.

## Try it

Download a Linux binary from [v1.1.0](https://github.com/iacstack/iac-policy-gate/releases/tag/v1.1.0) and run the Quickstart with a synthetic plan without provisioning anything in AWS. Then try your own policy and see [how to integrate the decision into CI](https://policygate.iacstack.io/pipelines/).

The gate works on its own and pairs with [IaC Stack](https://iacstack.io/): IaC Stack coordinates infrastructure execution, and IaC Policy Gate evaluates the proposed change and returns a decision for the workflow to act on. I'm documenting a [platform engineering proof of concept](https://github.com/DavidFerreira21/platform-engineering-poc) and will show them working together there.

If a security or approval rule changes tomorrow, how many pipelines will you need to edit?
