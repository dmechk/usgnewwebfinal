'use strict';

const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { signAccessToken } = require('../../src/utils/jwt');
const { ROLES } = require('../../src/config/roles');

describe('Role-Based Access Control (RBAC) Integration Tests', () => {
  async function createRoleUser(role, email) {
    return User.create({
      name: `${role} Test User`,
      email,
      password: 'password123!',
      role,
      isActive: true,
      passwordChangeRequired: false,
    });
  }

  let adminItUser;
  let adminGalleryUser;
  let adminHrUser;
  let dafUser;
  let mdUser;
  let loanOfficerUser;

  let tokenAdminIt;
  let tokenAdmin;
  let tokenAdminHr;
  let tokenDaf;
  let tokenMd;
  let tokenLoanOfficer;

  beforeEach(async () => {
    adminItUser = await createRoleUser(ROLES.ADMIN_IT, 'admin_it@usg.org');
    adminGalleryUser = await createRoleUser(ROLES.ADMIN, 'admin_gallery@usg.org');
    adminHrUser = await createRoleUser(ROLES.ADMIN_HR, 'admin_hr@usg.org');
    dafUser = await createRoleUser(ROLES.DAF, 'daf@usg.org');
    mdUser = await createRoleUser(ROLES.MD, 'md@usg.org');
    loanOfficerUser = await createRoleUser(ROLES.LOAN_OFFICER, 'loan@usg.org');

    tokenAdminIt = signAccessToken(adminItUser);
    tokenAdmin = signAccessToken(adminGalleryUser);
    tokenAdminHr = signAccessToken(adminHrUser);
    tokenDaf = signAccessToken(dafUser);
    tokenMd = signAccessToken(mdUser);
    tokenLoanOfficer = signAccessToken(loanOfficerUser);
  });

  describe('1. Roles and Permissions Matrix Discovery', () => {
    it('GET /api/v1/auth/roles returns canonical roles including LOAN_OFFICER and permission matrices', async () => {
      const res = await request(app).get('/api/v1/auth/roles');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.roles).toContain(ROLES.ADMIN_IT);
      expect(res.body.data.roles).toContain(ROLES.ADMIN);
      expect(res.body.data.roles).toContain(ROLES.ADMIN_HR);
      expect(res.body.data.roles).toContain(ROLES.DAF);
      expect(res.body.data.roles).toContain(ROLES.MD);
      expect(res.body.data.roles).toContain(ROLES.LOAN_OFFICER);
    });

    it('Signin response includes permissions array and role-appropriate dashboard landing URL', async () => {
      const res = await request(app).post('/api/v1/auth/signin').send({
        email: 'admin_gallery@usg.org',
        password: 'password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe(ROLES.ADMIN);
      expect(res.body.data.user.dashboardUrl).toBe('/admin/gallery-news');
      expect(Array.isArray(res.body.data.user.permissions)).toBe(true);
      expect(res.body.data.user.permissions).toContain('gallery:create');
      expect(res.body.data.user.permissions).not.toContain('applicants:status:update');
    });
  });

  describe('2. Gallery & News Access Control (ADMIN vs Others)', () => {
    it('ADMIN can create gallery items', async () => {
      const res = await request(app)
        .post('/api/v1/gallery')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          title: 'New Ultrasound Suite',
          imageUrl: 'https://example.com/gallery1.jpg',
          category: 'Facilities',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.item.title).toBe('New Ultrasound Suite');
    });

    it('ADMIN_HR is FORBIDDEN from creating gallery items', async () => {
      const res = await request(app)
        .post('/api/v1/gallery')
        .set('Authorization', `Bearer ${tokenAdminHr}`)
        .send({
          title: 'Unauthorized Suite',
          imageUrl: 'https://example.com/gallery1.jpg',
        });

      expect(res.status).toBe(403);
    });

    it('ADMIN can create news articles', async () => {
      const res = await request(app)
        .post('/api/v1/news')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          title: 'Annual Ultrasound Seminar 2026',
          content: 'Seminar details and schedule.',
          summary: 'Annual gathering.',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.article.title).toBe('Annual Ultrasound Seminar 2026');
    });

    it('DAF is FORBIDDEN from creating news articles', async () => {
      const res = await request(app)
        .post('/api/v1/news')
        .set('Authorization', `Bearer ${tokenDaf}`)
        .send({
          title: 'DAF News',
          content: 'Content',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('3. Careers Access Control (DAF vs Others)', () => {
    it('DAF can create a new career posting', async () => {
      const res = await request(app)
        .post('/api/v1/careers')
        .set('Authorization', `Bearer ${tokenDaf}`)
        .send({
          title: 'Senior Sonographer',
          department: 'Radiology',
          description: 'Looking for an experienced sonographer.',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.career.title).toBe('Senior Sonographer');
    });

    it('ADMIN (Gallery) is FORBIDDEN from creating career postings', async () => {
      const res = await request(app)
        .post('/api/v1/careers')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          title: 'Invalid Posting',
          department: 'Radiology',
          description: 'Description',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('4. Recruitment Access Control (ADMIN_HR vs Others)', () => {
    let applicantId;

    beforeEach(async () => {
      const applicantRes = await request(app).post('/api/v1/applicants').send({
        fullName: 'Candidate Alex',
        email: 'alex@example.com',
        phone: '+1234567890',
        coverLetter: 'Passionate about ultrasound imaging.',
      });
      applicantId = applicantRes.body.data.applicant.id;
    });

    it('ADMIN_HR can view applicants and update applicant status', async () => {
      const listRes = await request(app)
        .get('/api/v1/applicants')
        .set('Authorization', `Bearer ${tokenAdminHr}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.applicants.length).toBeGreaterThan(0);

      const statusRes = await request(app)
        .put(`/api/v1/applicants/${applicantId}/status`)
        .set('Authorization', `Bearer ${tokenAdminHr}`)
        .send({ status: 'INTERVIEW' });

      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.applicant.status).toBe('INTERVIEW');
    });

      it('DAF can read and manage applicant pipeline (4 recruitment modules)', async () => {
        const getRes = await request(app)
          .get('/api/v1/applicants')
          .set('Authorization', `Bearer ${tokenDaf}`);

        expect(getRes.status).toBe(200);

        const updateRes = await request(app)
          .put(`/api/v1/applicants/${applicantId}/status`)
          .set('Authorization', `Bearer ${tokenDaf}`)
        .send({ status: 'SCREENING' });

        expect(updateRes.status).toBe(200);
        expect(updateRes.body.data.applicant.status).toBe('SCREENING');
      });

      it('DAF is FORBIDDEN from financial products, KYC loan requests, and user management', async () => {
        const prodRes = await request(app)
          .patch('/api/v1/settings/products')
          .set('Authorization', `Bearer ${tokenDaf}`)
          .send({ data: [] });

        expect(prodRes.status).toBe(403);

        const loansRes = await request(app)
          .patch('/api/v1/settings/applications')
          .set('Authorization', `Bearer ${tokenDaf}`)
          .send({ data: [] });

        expect(loansRes.status).toBe(403);

        const usersRes = await request(app)
          .get('/api/v1/users')
          .set('Authorization', `Bearer ${tokenDaf}`);

        expect(usersRes.status).toBe(403);
      });
    });

    describe('5. MD (Managing Director) Oversight Permissions', () => {
      it('MD can read applicants and reports overview', async () => {
        const appRes = await request(app)
          .get('/api/v1/applicants')
          .set('Authorization', `Bearer ${tokenMd}`);

        expect(appRes.status).toBe(200);

        const repRes = await request(app)
          .get('/api/v1/reports/overview')
          .set('Authorization', `Bearer ${tokenMd}`);

        expect(repRes.status).toBe(200);
        expect(repRes.body.data.metrics).toBeDefined();
      });

      it('MD is read-only and FORBIDDEN from creating gallery items or careers', async () => {
        const postGallery = await request(app)
          .post('/api/v1/gallery')
          .set('Authorization', `Bearer ${tokenMd}`)
          .send({ title: 'MD Suite', imageUrl: 'https://example.com/test.jpg' });

        expect(postGallery.status).toBe(403);

        const postCareer = await request(app)
          .post('/api/v1/careers')
          .set('Authorization', `Bearer ${tokenMd}`)
          .send({ title: 'MD Job', department: 'Executive', description: 'Desc' });

        expect(postCareer.status).toBe(403);

        const patchLeaders = await request(app)
          .patch('/api/v1/settings/leaders')
          .set('Authorization', `Bearer ${tokenMd}`)
          .send({ data: [] });

        expect(patchLeaders.status).toBe(403);

        const postBestEmployee = await request(app)
          .post('/api/v1/best-employee')
          .set('Authorization', `Bearer ${tokenMd}`)
          .send({ name: 'Attempted Override' });

        expect(postBestEmployee.status).toBe(403);

        const getPassword = await request(app)
          .get(`/api/v1/users/${adminItUser.id}/password`)
          .set('Authorization', `Bearer ${tokenMd}`);

        expect(getPassword.status).toBe(403);
      });
    });

      describe('6. LOAN_OFFICER & ADMIN Media Departmental Isolation', () => {
        it('LOAN_OFFICER can manage products and loan applications, and view loan reports only', async () => {
          const prodRes = await request(app)
            .patch('/api/v1/settings/products')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`)
            .send({ data: [{ id: 'p1', name: 'Agricultural Loan' }] });

          expect(prodRes.status).toBe(200);

          const appRes = await request(app)
            .patch('/api/v1/settings/applications')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`)
            .send({ data: [{ id: 'a1', type: 'Loan', status: 'Pending Review' }] });

          expect(appRes.status).toBe(200);

          const loanReportRes = await request(app)
            .get('/api/v1/reports/loans')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`);

          expect(loanReportRes.status).toBe(200);
          expect(loanReportRes.body.data.totalProducts).toBe(1);

          const forbiddenCareers = await request(app)
            .post('/api/v1/careers')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`)
            .send({ title: 'Loan Officer Job Attempt', department: 'HR', description: 'Forbidden' });
          expect(forbiddenCareers.status).toBe(403);

          const forbiddenApplicants = await request(app)
            .get('/api/v1/applicants')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`);
          expect(forbiddenApplicants.status).toBe(403);

          const forbiddenUsers = await request(app)
            .get('/api/v1/users')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`);
          expect(forbiddenUsers.status).toBe(403);
        });

        it('ADMIN (Media) is FORBIDDEN from user management and audit logs, but allowed on inquiries & adverts', async () => {
          const usersRes = await request(app)
            .get('/api/v1/users')
            .set('Authorization', `Bearer ${tokenAdmin}`);
          expect(usersRes.status).toBe(403);

          const auditRes = await request(app)
            .get('/api/v1/audit-logs')
            .set('Authorization', `Bearer ${tokenAdmin}`);
          expect(auditRes.status).toBe(403);

          const inqRes = await request(app)
            .get('/api/v1/inquiries')
            .set('Authorization', `Bearer ${tokenAdmin}`);
          expect(inqRes.status).toBe(200);

          const advertsRes = await request(app)
            .patch('/api/v1/settings/headerAdverts')
            .set('Authorization', `Bearer ${tokenAdmin}`)
            .send({ data: { enabled: true, items: [] } });
          expect(advertsRes.status).toBe(200);

          const branchesRes = await request(app)
            .patch('/api/v1/settings/branches')
            .set('Authorization', `Bearer ${tokenAdmin}`)
            .send({ data: [] });
          expect(branchesRes.status).toBe(403);
        });

        it('Member KYC & Loan Requests persist in MongoDB without public exposure and respect RBAC', async () => {
          const submitRes = await request(app)
            .post('/api/v1/applications')
            .send({
              fullName: 'Claudine Mukamana',
              idNumber: '1199070012345012',
              phone: '+250788123456',
              sector: 'Gakenke',
              type: 'loans',
              productName: 'Agricultural Seasonal Loan',
              occupation: 'Coffee Farmer',
              amount: 500000,
            });
          expect(submitRes.status).toBe(201);
          expect(submitRes.body.data.application.appNumber).toMatch(/^UB-APPL-/);
          const createdId = submitRes.body.data.application.id;

          // Unauthenticated caller cannot list sensitive KYC applications
          const unauthList = await request(app).get('/api/v1/applications');
          expect(unauthList.status).toBe(401);

          // Public settings must not leak applications array
          const publicSettings = await request(app).get('/api/v1/settings');
          expect(publicSettings.status).toBe(200);
          expect(publicSettings.body.data.settings.applications).toBeUndefined();

          // DAF and ADMIN Media are FORBIDDEN from KYC applications
          const dafApps = await request(app)
            .get('/api/v1/applications')
            .set('Authorization', `Bearer ${tokenDaf}`);
          expect(dafApps.status).toBe(403);

          // MD can read KYC applications, but is FORBIDDEN from approving/deleting
          const mdList = await request(app)
            .get('/api/v1/applications')
            .set('Authorization', `Bearer ${tokenMd}`);
          expect(mdList.status).toBe(200);
          expect(mdList.body.data.applications.length).toBe(1);

          const mdApprove = await request(app)
            .put(`/api/v1/applications/${createdId}/status`)
            .set('Authorization', `Bearer ${tokenMd}`)
            .send({ status: 'approved' });
          expect(mdApprove.status).toBe(403);

          // LOAN_OFFICER can approve in MongoDB
          const loApprove = await request(app)
            .put(`/api/v1/applications/${createdId}/status`)
            .set('Authorization', `Bearer ${tokenLoanOfficer}`)
            .send({ status: 'approved' });
          expect(loApprove.status).toBe(200);
          expect(loApprove.body.data.application.status).toBe('approved');
        });
      });

      describe('7. Self Profile & Photo Updates and ADMIN_IT Super Admin', () => {
        it('Authenticated user can update their own profile and profile photo without elevating role', async () => {
          const res = await request(app)
            .put('/api/v1/auth/profile')
            .set('Authorization', `Bearer ${tokenLoanOfficer}`)
            .send({
              name: 'Updated Loan Officer',
              phone: '+250788000111',
              profilePhoto: '/uploads/avatars/sample-loan.png',
              role: ROLES.ADMIN_IT,
            });

          expect(res.status).toBe(200);
          expect(res.body.data.user.name).toBe('Updated Loan Officer');
          expect(res.body.data.user.profilePhoto).toBe('/uploads/avatars/sample-loan.png');
          expect(res.body.data.user.role).toBe(ROLES.LOAN_OFFICER);
        });
        it('ADMIN_IT can assign and promote user roles', async () => {
          const targetUser = await createRoleUser(ROLES.ADMIN, 'promotee@usg.org');

          const res = await request(app)
            .put(`/api/v1/users/${targetUser.id}/role`)
            .set('Authorization', `Bearer ${tokenAdminIt}`)
            .send({ role: ROLES.ADMIN_HR });

          expect(res.status).toBe(200);
          expect(res.body.data.user.role).toBe(ROLES.ADMIN_HR);

          const refreshed = await User.findById(targetUser.id);
          expect(refreshed.role).toBe(ROLES.ADMIN_HR);
        });

        it('Non-super-admins cannot assign roles', async () => {
          const targetUser = await createRoleUser(ROLES.ADMIN, 'promotee2@usg.org');

          const res = await request(app)
            .put(`/api/v1/users/${targetUser.id}/role`)
            .set('Authorization', `Bearer ${tokenAdminHr}`)
            .send({ role: ROLES.ADMIN_IT });

          expect(res.status).toBe(403);
        });

        it('ADMIN_IT can view audit logs', async () => {
          const res = await request(app)
            .get('/api/v1/audit-logs')
            .set('Authorization', `Bearer ${tokenAdminIt}`);

          expect(res.status).toBe(200);
          expect(res.body.success).toBe(true);
          expect(Array.isArray(res.body.data.logs)).toBe(true);
        });

        it('DAF is FORBIDDEN from viewing audit logs', async () => {
          const res = await request(app)
            .get('/api/v1/audit-logs')
            .set('Authorization', `Bearer ${tokenDaf}`);

          expect(res.status).toBe(403);
        });
      });
    });
