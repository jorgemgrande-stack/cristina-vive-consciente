-- Additive. Existing invoices keep NULL in both fields (also those already marked as paid).
ALTER TABLE `invoices`
  ADD COLUMN `paymentMethod` VARCHAR(20) NULL,
  ADD COLUMN `paymentReference` VARCHAR(500) NULL;
