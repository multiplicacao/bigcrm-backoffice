-- Cobrança das mensalidades pela Vindi (Vindi Pagamentos, ex-Yapay), no mesmo formato do bigdrop-node.
--
-- Sem cartão salvo e sem cobrança automática: cada mensalidade é paga pelo cliente em /pagamento
-- (cartão digitado ou PIX). Conta nova (`contas.status = 'pendente'`) só abre /pagamento até a primeira
-- cobrança ser aprovada. Conta que vence tem DIAS_TOLERANCIA (vindi_config.dias_tolerancia, padrão 2)
-- de tolerância e depois vira `inadimplente`, também só com /pagamento liberado.
--
-- vindi_config: linha única (id = 1), editada pelo bigcrm-backoffice. Os tokens ficam cifrados com a
-- VINDI_SECRETS_KEY (config/criptoFinanceiro.js): o painel e o backoffice precisam da MESMA chave.
-- vindi_assinaturas: uma por conta. `status`: ativa | cancelada | isenta. Conta ativa SEM linha aqui
-- ainda não entrou na cobrança (as contas anteriores à Vindi) e nunca é bloqueada.
-- vindi_cobrancas: uma linha por mensalidade (vencimento) e tentativa.

CREATE TABLE IF NOT EXISTS `vindi_config` (
  `id` tinyint NOT NULL DEFAULT 1,
  `ambiente` varchar(10) NOT NULL DEFAULT 'sandbox',
  `token_account_cifrado` varchar(500) DEFAULT NULL,
  `reseller_token_cifrado` varchar(500) DEFAULT NULL,
  `webhook_secret_cifrado` varchar(500) DEFAULT NULL,
  `dias_tolerancia` int NOT NULL DEFAULT 2,
  `atualizado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `atualizado_por` varchar(120) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO `vindi_config` (`id`) VALUES (1);

CREATE TABLE IF NOT EXISTS `vindi_assinaturas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `conta_id` bigint NOT NULL,
  `forma_pagamento` varchar(20) NOT NULL,
  `card_bandeira` varchar(20) DEFAULT NULL,
  `card_final4` char(4) DEFAULT NULL,
  `nome_cobranca` varchar(160) DEFAULT NULL,
  `email_cobranca` varchar(254) DEFAULT NULL,
  `telefone_cobranca` varchar(20) DEFAULT NULL,
  `documento_cifrado` varchar(255) DEFAULT NULL,
  `endereco_cep` varchar(9) DEFAULT NULL,
  `endereco_rua` varchar(160) DEFAULT NULL,
  `endereco_numero` varchar(20) DEFAULT NULL,
  `endereco_bairro` varchar(120) DEFAULT NULL,
  `endereco_cidade` varchar(120) DEFAULT NULL,
  `endereco_estado` char(2) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ativa',
  `dia_vencimento` tinyint NOT NULL,
  `proxima_cobranca_em` date NOT NULL,
  `tentativas_ciclo_atual` tinyint NOT NULL DEFAULT 0,
  `ultima_cobranca_em` datetime DEFAULT NULL,
  `ultimo_erro` varchar(500) DEFAULT NULL,
  `criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_vindi_assinatura_conta` (`conta_id`),
  KEY `idx_vindi_assinatura_status_proxima` (`status`, `proxima_cobranca_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `vindi_cobrancas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `assinatura_id` bigint NOT NULL,
  `conta_id` bigint NOT NULL,
  `vindi_transaction_id` varchar(60) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  `status_vindi_id` smallint DEFAULT NULL,
  `forma_pagamento` varchar(20) NOT NULL,
  `valor` decimal(10,2) NOT NULL,
  `tentativa` tinyint NOT NULL DEFAULT 1,
  `vencimento` date NOT NULL,
  `pago_em` datetime DEFAULT NULL,
  `qrcode_path` text,
  `url_pagamento` varchar(500) DEFAULT NULL,
  `payload_requisicao` text,
  `payload_resposta` mediumtext,
  `erro` varchar(500) DEFAULT NULL,
  `criado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vindi_cobranca_assinatura` (`assinatura_id`, `criado_em`),
  KEY `idx_vindi_cobranca_conta` (`conta_id`, `criado_em`),
  KEY `idx_vindi_cobranca_status` (`status`),
  KEY `idx_vindi_cobranca_tx` (`vindi_transaction_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
