from apps.ai_engine.providers.gemini_provider import call_gemini_api
from apps.services.agent_executor import parse_and_execute_agent_action

def process_copilot_chat_with_gemini(user_query: str, user=None) -> dict:
    """
    Procurement Copilot Chat & Action Execution Service powered by Google Gemini AI & Live Database RAG.
    Handles plain English questions ("Which vendor offers best value?", "Can I award with 2 quotes?")
    and autonomous action execution ("Create an RFQ for 50 Dell laptops under ₹4,000,000").
    """
    # 1. Check autonomous agent action first (Level 4 PR/RFQ staging or Level 5 Financial stops)
    agent_res = parse_and_execute_agent_action(user_query, user=user)
    if agent_res.get("reply_markdown"):
        return {
            "query": user_query,
            "reply": agent_res["reply_markdown"],
            "action_executed": agent_res.get("action_executed", False),
            "action_data": agent_res,
            "provider": "google-gemini-agent"
        }

    # 2. Assemble Live Enterprise RAG Database Context
    from apps.vendors.models import Vendor
    from apps.contracts.models import Contract
    from apps.procurement.models import PurchaseRequest

    active_vendors = list(Vendor.objects.filter(status='ACTIVE').order_by('-rating')[:6])
    vendor_lines = [f"- {v.company_name}: Rating {v.rating}★, Quality {v.quality_score}%, On-Time {v.on_time_delivery_rate}%, Risk: {v.risk_level}" for v in active_vendors]

    active_contracts = list(Contract.objects.filter(status='ACTIVE').order_by('end_date')[:5])
    contract_lines = [f"- {c.contract_number} ({c.title}): Supplier '{c.vendor.company_name if c.vendor else 'N/A'}', Value ₹{c.value:,.2f}, Expiry {c.end_date.strftime('%Y-%m-%d') if c.end_date else 'N/A'}" for c in active_contracts]

    recent_prs = list(PurchaseRequest.objects.all().order_by('-created_at')[:4])
    pr_lines = [f"- {p.request_number}: '{p.title}', ₹{p.total_budget:,.2f}, Status: {p.status}" for p in recent_prs]

    rag_context = (
        "Enterprise Database Records:\n"
        "Active Suppliers:\n" + ("\n".join(vendor_lines) if vendor_lines else "- No active suppliers recorded") + "\n\n"
        "Active Contracts & Schedules:\n" + ("\n".join(contract_lines) if contract_lines else "- No active contracts recorded") + "\n\n"
        "Recent Requisitions:\n" + ("\n".join(pr_lines) if pr_lines else "- No recent requisitions recorded") + "\n\n"
        "Procurement Compliance Policy:\n"
        "- Minimum Quotations: Competitive tenders require a minimum of 3 vendor quotations before final award. Awards with only 2 quotes require formal single-source justification signed by Department Head.\n"
        "- Spend Tiers: Under ₹500,000 requires Procurement Manager approval; Above ₹500,000 requires Executive Finance approval.\n"
        "- Financial Hard-Stop: Automatic fund transfers cannot be executed via conversational chat. They must be routed through the 3-Way Matching Disbursement ledger."
    )

    prompt = f"""
    You are AI Procurement Copilot, an enterprise assistant for spend analytics, contract governance, and supplier evaluation.

    {rag_context}

    User Question: "{user_query}"

    Provide a helpful, direct, and executive answer formatted in markdown. Always reference specific suppliers, contracts, or compliance rules from the enterprise database above.
    """

    gemini_res = call_gemini_api(
        prompt=prompt,
        system_instruction="You are AI Procurement Copilot, an enterprise assistant for spend analytics, contract terms, and supplier ratings.",
        json_mode=False
    )

    if gemini_res and "text" in gemini_res:
        # Strip markdown fences if Gemini wrapped it in ```markdown
        raw_text = gemini_res["text"].strip()
        if raw_text.startswith("```markdown"):
            raw_text = raw_text[11:]
        if raw_text.startswith("```json"):
            raw_text = raw_text[7:]
        if raw_text.endswith("```"):
            raw_text = raw_text[:-3]
        return {
            "query": user_query,
            "reply": raw_text.strip(),
            "action_executed": False,
            "provider": "google-gemini"
        }

    # 3. Dynamic RAG Fallback (Provides accurate database answers when LLM quota is exhausted)
    q_lower = user_query.lower()
    if any(w in q_lower for w in ["vendor", "supplier", "value", "lowest", "best", "price", "rate"]):
        top_v = active_vendors[0] if active_vendors else None
        fallback_reply = (
            f"### 📊 Supplier Evaluation Analysis\n\n"
            f"Based on real-time database ratings for **{len(active_vendors)} active vendors**:\n\n"
            + ("\n".join([f"- **{v.company_name}**: Rating **{v.rating}★** (Risk: `{v.risk_level}`, On-Time: `{v.on_time_delivery_rate}%`)" for v in active_vendors[:3]]) if active_vendors else "- No active vendors found.") +
            f"\n\n**Recommendation**: " + (f"**{top_v.company_name}** holds the highest performance and reliability score ({top_v.rating}★)." if top_v else "Onboard approved vendors to begin benchmarking.")
        )
    elif any(w in q_lower for w in ["contract", "expire", "renewal", "renew"]):
        fallback_reply = (
            f"### 📜 Active Contracts & Expiration Schedule\n\n"
            f"Inspecting **{len(active_contracts)} active agreements** in the ledger:\n\n"
            + ("\n".join([f"- **{c.contract_number}** ({c.title}): Ends `{c.end_date.strftime('%B %d, %Y') if c.end_date else 'N/A'}` | Value: ₹{c.value:,.2f}" for c in active_contracts]) if active_contracts else "- No active contracts currently expiring.") +
            f"\n\n*Proactive Alert: Automated 30-day renewal alerts will trigger to avoid lapse in service terms.*"
        )
    elif any(w in q_lower for w in ["quotation", "quote", "two quotes", "2 quotes", "award", "rule", "policy"]):
        fallback_reply = (
            f"### ⚖️ Procurement Policy Compliance\n\n"
            f"Regarding awarding with only two quotes:\n\n"
            f"- **Standard Requirement**: Enterprise policy mandates a minimum of **3 competitive vendor quotes** for competitive bidding tenders.\n"
            f"- **Exception Procedure**: Awarding with only 2 quotations is permitted **only** if a *Single-Source / Insufficient Bidders Waiver* is submitted with documented market justification.\n"
            f"- **Approval Level**: Requires written sign-off by the **Head of Procurement** before Purchase Order generation."
        )
    else:
        fallback_reply = (
            f"### 🤖 AI Procurement Copilot Assistant\n\n"
            f"Analysis for **\"{user_query}\"** across organizational records:\n\n"
            f"- **Suppliers Tracked**: {len(active_vendors)} active vetted vendors.\n"
            f"- **Active Contracts**: {len(active_contracts)} ongoing vendor agreements.\n"
            f"- **Approval Threshold**: Standard requisition limit is ₹5,00,000 (Tier 1). Requisitions exceeding ₹5,00,000 route to Finance.\n\n"
            f"Ask me to draft RFQs, compare quotes, audit contract PDFs, or inspect specific vendor ratings."
        )

    return {
        "query": user_query,
        "reply": fallback_reply,
        "action_executed": False,
        "provider": "enterprise-database-rag"
    }
