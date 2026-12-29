## ADDED Requirements

### Requirement: Onboarding progress is persisted, idempotent and recoverable
Every onboarding transition SHALL have one canonical versioned state and SHALL complete on the server before the client advances.

The canonical v1 order SHALL be clinic profile, clinic location, agent context (area and specialties), schedule, services, agent prompt/personality configuration, WhatsApp connection and subscription billing. Agent configuration steps SHALL remain available even when the runtime `ai_agent` capability is disabled.

#### Scenario: Completion persistence fails
- **WHEN** the final server transition returns an error or times out
- **THEN** the UI remains recoverable, exposes retry and does not navigate as completed

#### Scenario: Bootstrap hangs
- **WHEN** onboarding bootstrap exceeds the configured timeout
- **THEN** the request is aborted and the user receives retry and safe navigation options

#### Scenario: User reaches the final onboarding step
- **WHEN** the WhatsApp step is finished or explicitly skipped according to server-authoritative capability
- **THEN** subscription billing is rendered as the eighth and final step

### Requirement: Subscription trial requires a registered card
The subscription billing step SHALL explain the 14-day free trial, require valid card and customer data, and SHALL only complete onboarding after the provider confirms a `trialing` or `active` subscription.

#### Scenario: User attempts to finish without a card
- **WHEN** no confirmed subscription exists and the required card form has not completed successfully
- **THEN** the final completion action remains blocked and onboarding stays recoverable on the billing step

#### Scenario: Provider accepts the card
- **WHEN** the billing provider confirms the subscription
- **THEN** the server records the 14-day trial state without persisting raw card number or CCV and permits the final onboarding transition

### Requirement: WhatsApp providers are independently selectable
Evolution QR and Meta Cloud API SHALL have independent feature flags, configuration validation, connection status and webhook verification.

#### Scenario: Evolution is selected for initial rollout
- **WHEN** an authorized clinic starts connection
- **THEN** a QR session is created as the primary connection, status transitions are observable and Meta remains disabled unless its own fallback capability is explicitly enabled

#### Scenario: Authenticated user sends a message
- **WHEN** a clinic user invokes the send use case
- **THEN** the user session authorizes the action while the internal drain token remains exclusive to worker/drain operations
