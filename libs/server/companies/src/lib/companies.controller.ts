import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  CsrfGuard,
  CurrentUser,
  Roles,
  RolesGuard,
  SessionGuard,
} from '@ghosting-index/server/auth';
import { PaginationQueryDto } from '@ghosting-index/server/core';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import {
  ClaimCompanyDto,
  CompanySearchQueryDto,
  CreateCompanyDisputeDto,
  CreateCompanyResponseDto,
  UpdateDisputeDto,
} from './companies.dtos';
import { CompaniesService } from './companies.service';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  search(@Query() query: CompanySearchQueryDto) {
    return this.companiesService.search(query);
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post(':companyId/claim')
  claim(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('companyId') companyId: string,
    @Body() body: ClaimCompanyDto,
  ) {
    return this.companiesService.claimCompany(user, companyId, body);
  }

  @UseGuards(SessionGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('admin/claims')
  claimRequests(@Query() query: PaginationQueryDto) {
    return this.companiesService.listClaimRequests(query);
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  @Post('admin/claims/:representativeId/approve')
  approveClaim(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('representativeId') representativeId: string,
  ) {
    return this.companiesService.approveClaim(user, representativeId);
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post(':companyId/responses')
  createResponse(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('companyId') companyId: string,
    @Body() body: CreateCompanyResponseDto,
  ) {
    return this.companiesService.createResponse(user, companyId, body);
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post(':companyId/disputes')
  createDispute(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('companyId') companyId: string,
    @Body() body: CreateCompanyDisputeDto,
  ) {
    return this.companiesService.createDispute(user, companyId, body);
  }

  @UseGuards(SessionGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR, UserRole.COMPANY_REPRESENTATIVE)
  @Get('admin/disputes')
  listDisputes(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Query() query: PaginationQueryDto,
  ) {
    return this.companiesService.listDisputes(user, query);
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Patch('admin/disputes/:disputeId')
  updateDispute(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('disputeId') disputeId: string,
    @Body() body: UpdateDisputeDto,
  ) {
    return this.companiesService.updateDispute(user, disputeId, body);
  }

  @UseGuards(SessionGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Get('admin/management')
  management(@Query() query: PaginationQueryDto) {
    return this.companiesService.listManagement(query);
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  @Post(':companyId/recompute-snapshot')
  recomputeSnapshot(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('companyId') companyId: string,
  ) {
    return this.companiesService.recomputeSnapshot(user, companyId);
  }

  @Get(':slug')
  profile(@Param('slug') slug: string) {
    return this.companiesService.getPublicProfile(slug);
  }
}
