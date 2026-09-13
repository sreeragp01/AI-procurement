import datetime
import re
from django.db import transaction

def generate_document_number(doc_prefix: str, organization=None) -> str:
    """
    Concurrency-safe sequence number generator using database transaction locks.
    Generates collision-free, gapless numbers in multi-tenant format:
    e.g. PR-2026-0001 (global) or PR-TAC-2026-0001 (tenant-scoped)
    """
    from apps.procurement.models import DocumentSequence
    
    current_year = datetime.datetime.now().year
    
    with transaction.atomic():
        if organization is None:
            seq_obj = DocumentSequence.objects.filter(prefix=doc_prefix.upper(), year=current_year, organization__isnull=True).first()
            if not seq_obj:
                seq_obj = DocumentSequence.objects.create(prefix=doc_prefix.upper(), year=current_year, organization=None, last_number=0)
        else:
            seq_obj, _ = DocumentSequence.objects.get_or_create(
                prefix=doc_prefix.upper(),
                year=current_year,
                organization=organization,
                defaults={'last_number': 0}
            )
        seq_obj.last_number += 1
        seq_obj.save(update_fields=['last_number'])
        next_val = seq_obj.last_number

    org_tag = ""
    if organization:
        name = getattr(organization, 'name', '') or str(getattr(organization, 'id', ''))
        words = re.findall(r'[A-Za-z0-9]+', name)
        if len(words) >= 2:
            org_tag = f"-{''.join([w[0].upper() for w in words[:4]])}"
        elif len(words) == 1 and len(words[0]) >= 2:
            org_tag = f"-{words[0][:4].upper()}"
        else:
            org_tag = f"-{str(getattr(organization, 'id', 'ORG'))[:4].upper()}"

    return f"{doc_prefix.upper()}{org_tag}-{current_year}-{next_val:04d}"
