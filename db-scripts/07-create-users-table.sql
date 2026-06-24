USE `full-stack-ecommerce`;

CREATE TABLE IF NOT EXISTS `users` (
  `id`       BIGINT       NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50)  NOT NULL,
  `email`    VARCHAR(100) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role`     VARCHAR(50)  NOT NULL DEFAULT 'ROLE_USER',
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_username` (`username`),
  UNIQUE KEY `UK_email`    (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
