import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Public } from '@ghosting-index/server/auth';
import { ContactRequestDto } from './legal.dtos';
import { LegalService } from './legal.service';

@Controller('legal')
@Public()
export class LegalController {
  constructor(private readonly legalService: LegalService) {}

  @Get()
  listDocuments() {
    return this.legalService.listDocuments();
  }

  @Get(':key')
  getDocument(@Param('key') key: 'legal-notice' | 'terms' | 'privacy-policy' | 'moderation-policy' | 'methodology') {
    return this.legalService.getDocument(key);
  }

  @Post('contact')
  contact(@Body() body: ContactRequestDto) {
    return this.legalService.submitContactRequest(body);
  }
}
