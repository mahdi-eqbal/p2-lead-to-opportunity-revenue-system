# Implementation Review Notes

## Scope and reproducibility

The original v1.0.0 case study recorded Salesforce Lead creation/reuse and a native follow-up Task. Opportunity conversion, opportunity creation and downstream deal lifecycle are not demonstrated by the published workflow. The title describes the broader revenue motion, not proof of Opportunity automation.

Apply SQL migrations 001, 002 and 003 in order in a disposable Supabase environment. The Salesforce custom fields and record-triggered Flow must be configured separately; their deployable metadata is not included. Bind n8n credentials and the Salesforce OAuth endpoint to your test environment. Keep the workflow inactive until regression checks pass.

## Static-review corrections on main

- Added the missing rejection table and durable qualification/routing reasons and SLA timestamps.
- Reject malformed lead payloads, malformed email addresses, invalid IDs and out-of-range employee counts. Escape external IDs in the SOQL string literal; reject incomplete/ambiguous lookup results.
- Align moderate-fit/high-intent qualification with the documented decision matrix; route Enterprise Review and Manual Review to a non-CRM terminal review path rather than starting an automatic SLA.
- Persist review outcomes and decision reasons. Add separate persistent error outputs for OAuth, Lead creation and Lead updates; do not retry an uncertain write blindly.
- Preserve existing non-Not Started Salesforce SLA fields on repeated lead intake and reflect those fields in the operational attempt.

## Remaining verification boundaries

- Repository CI checks syntax and local references, not Salesforce/n8n execution. The original PASS matrix and screenshots are historical; the current main branch needs end-to-end regression testing.
- Salesforce lookup-before-create is not an atomic upsert. Deploy the documented unique External Lead ID field and reconcile ambiguous writes before retry. A native Flow must be checked for repeated Task creation.
- Completion currently reflects the CRM Lead write, not independent confirmation that the native Flow created exactly one correctly owned Task.
- SLA calculation currently uses elapsed hours (2/4/24), not a business-hours calendar, holidays or timezone-specific working hours. Actual engagement verification and escalation are policy requirements, not implemented in the public export. Partner referrals currently have medium intent, so their automatic qualification/SLA path needs an explicit business rule before activation.
- The SLA clock is proposed before CRM confirmation, not evidence that an owner has been assigned. Existing Lead updates and concurrent events still require state reconciliation.
- ICP logic currently uses country and company size as proxies; it does not verify company business model. Salesforce Flow metadata, live credentials, runtime logs, and live database access were not available during this review.
