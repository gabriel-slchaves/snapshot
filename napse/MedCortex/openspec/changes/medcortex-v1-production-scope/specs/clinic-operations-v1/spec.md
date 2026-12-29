## ADDED Requirements

### Requirement: Dashboard actions and metrics are functional

Dashboard SHALL remove Export, provide a functional New Consultation action and render real metric states.

#### Scenario: Metrics are unavailable

- **WHEN** the API cannot provide a metric
- **THEN** Dashboard displays loading, empty or error state and never substitutes fabricated production data

### Requirement: Services support verified lifecycle operations

Authorized managers SHALL create, update and soft-delete services with validated duration, mode and price.

#### Scenario: Service is referenced by an appointment

- **WHEN** the service is deleted
- **THEN** historical appointment meaning is preserved and future selection excludes the deleted service

### Requirement: Operational finance is separate from subscription billing

Finance SHALL maintain clinic revenue/expense ledger entries and SHALL NOT reuse SaaS subscription invoices as clinic operational transactions.

#### Scenario: Paid entry is corrected

- **WHEN** an authorized user corrects a settled entry
- **THEN** the system creates an auditable adjustment or reversal instead of erasing financial history

### Requirement: Finance is delivered as a dedicated clinic module

The future Finance module SHALL own clinic receivables and payables, SHALL remain separate from MedCortex subscription billing and SHALL remain unavailable until its dedicated workstream is implemented and accepted.

#### Scenario: Patient care creates a receivable

- **WHEN** an appointment, examination or procedure reaches the configured billable status, initially `finalized`
- **THEN** Finance creates or offers an idempotent clinic receivable linked to the appointment/service and records the payment method as cash, card, PIX or health insurance

#### Scenario: Clinic expense is registered

- **WHEN** an authorized user records a fixed or variable expense
- **THEN** Finance stores its category, competence date, due date, settlement state and audit trail without mixing it with SaaS billing

### Requirement: Medical payouts are plan-entitled

Automatic percentage or fixed-value payouts to doctors and healthcare professionals SHALL only be available to the future clinic plan and SHALL require an explicit entitlement and payout rule.

#### Scenario: Clinic-plan payout is calculated

- **WHEN** an eligible professional completes a billable appointment and the clinic plan enables payouts
- **THEN** Finance calculates the configured percentage or fixed amount once and preserves the calculation inputs for audit

### Requirement: Fiscal documents and management reports have explicit provider gates

NFS-e issuance SHALL use a dedicated municipal or fiscal provider integration. Cash flow and DRE SHALL remain unavailable until the Asaas payment workflow and its reconciliation contract are implemented.

#### Scenario: NFS-e provider is unavailable

- **WHEN** the clinic has no supported and configured fiscal provider
- **THEN** the UI does not claim that invoice issuance is active and does not create a simulated fiscal document

#### Scenario: Asaas payment workflow is not implemented

- **WHEN** the operational ledger exists but the Asaas payment workflow is unavailable
- **THEN** Finance does not expose cash-flow or DRE reports as authoritative
