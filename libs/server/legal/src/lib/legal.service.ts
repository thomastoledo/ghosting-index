import { Injectable } from '@nestjs/common';
import { AUDIT_ACTIONS, PUBLIC_DISCLAIMER } from '@ghosting-index/shared/constants';
import { LegalDocumentDto } from '@ghosting-index/shared/types';
import { AuditService } from '@ghosting-index/server/audit';
import { MailService } from '@ghosting-index/server/core';
import { ScoringService } from '@ghosting-index/server/scoring';
import { ContactRequestDto } from './legal.dtos';

export const LEGAL_DOCUMENTS: Record<
  LegalDocumentDto['key'],
  LegalDocumentDto
> = {
  'legal-notice': {
    key: 'legal-notice',
    title: 'Legal Notice',
    version: '2026-03-13',
    content:
      'Ghosting Index is a structured observatory of recruitment process quality. Public pages contain aggregated statistics only. Raw submissions, evidence, and personal data are never exposed publicly.',
  },
  terms: {
    key: 'terms',
    title: 'Terms of Use',
    version: '2026-03-13',
    content:
      'Users must provide truthful, structured, privacy-safe submissions. Personal accusations, recruiter names, screenshots, or defamatory content are prohibited in the MVP.',
  },
  'privacy-policy': {
    key: 'privacy-policy',
    title: 'Privacy Policy',
    version: '2026-03-13',
    content:
      'The platform follows data minimisation, moderation before publication, private evidence handling, soft deletion hooks, and user export/deletion request workflows.',
  },
  'moderation-policy': {
    key: 'moderation-policy',
    title: 'Moderation Policy',
    version: '2026-03-13',
    content:
      'Only validated, moderated submissions may influence public aggregates. Moderators review privacy risk, structure quality, duplication risk, and legal escalation factors before any snapshot is published.',
  },
  methodology: {
    key: 'methodology',
    title: 'Methodology',
    version: '2026-03-13',
    content: PUBLIC_DISCLAIMER,
  },
};

@Injectable()
export class LegalService {
  constructor(
    private readonly scoringService: ScoringService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {}

  listDocuments(): LegalDocumentDto[] {
    return Object.values(LEGAL_DOCUMENTS);
  }

  getDocument(key: LegalDocumentDto['key']): LegalDocumentDto {
    return key === 'methodology'
      ? {
          ...LEGAL_DOCUMENTS.methodology,
          content: JSON.stringify(this.scoringService.getMethodology(), null, 2),
        }
      : LEGAL_DOCUMENTS[key];
  }

  async submitContactRequest(body: ContactRequestDto): Promise<{ status: 'ok' }> {
    await this.mailService.send({
      to: 'legal@ghosting-index.local',
      subject: `[Ghosting Index] ${body.subject}`,
      text: `Contact request from ${body.email ?? 'anonymous'}\n\n${body.message}`,
    });
    await this.auditService.record({
      actionType: AUDIT_ACTIONS.companyDisputeCreated,
      entityType: 'legal_contact_request',
      metadata: {
        email: body.email ?? null,
        subject: body.subject,
      },
    });

    return {
      status: 'ok',
    };
  }
}
