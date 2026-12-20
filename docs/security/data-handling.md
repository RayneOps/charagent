# Data handling review draft

Private evaluation only. No certification claim. Before launch verify the merchant and operator identities, controller and processor roles, contracts, lawful basis per purpose, privacy contact, notices, data subject requests, processor instructions, risk assessments and cross-border transfer review against the [Nigeria Data Protection Act](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf). Review registration and incident obligations with qualified local counsel.

Proposed vendor register, subject to executed agreements and region review

| Service | Proposed data and purpose |
|---|---|
| VPS operator and separate backup operator | Account and workspace storage, encrypted recovery |
| Meta | Authorized WhatsApp number, message text, recipient and delivery events |
| NVIDIA | Minimized questions and selected published facts for draft generation only |
| Brevo | Account address and expiring account links |
| Paystack | Merchant billing email, plan, subscription and transaction references |

Do not use real chats in tests or for shared model training. Never include credentials, full message text or payment payloads in operational tickets. Treat stored prompts and notes as customer data. Review redaction coverage before live use. No media downloads. Preserve opt-outs independently of message deletion. Default proposed body retention 90 days. Raw webhook payloads expire after seven days when the scheduler runs. Financial records need a separately approved schedule. Lapsed accounts should retain read/export and recovery, with no outbound, and minimize inbound storage under the approved retention policy. The complete lapse, deletion, suppression and restore reconciliation process is a launch gate.
