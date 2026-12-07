package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.reve.shop.security.JwtService;
import com.reve.shop.security.UserAccountPrincipalService;
import com.reve.shop.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class WorkforceRbacSystemTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JwtService jwtService;
    @Autowired private UserAccountPrincipalService principalService;

    private String tokenFor(String username) {
        UserPrincipal up = principalService.loadByUsernameOrEmail(username).orElseThrow();
        return jwtService.generateToken(up);
    }

    @Test
    void employeeCrudDetailAndBranchScope() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String baristaToken = tokenFor("test.barista");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        Long hcm1 = jdbc.queryForObject("SELECT id FROM branches WHERE code = 'HCM-01'", Long.class);

        // Unauthorized employee creation denied
        mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + baristaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("employeeCode", "EMP-DENY", "fullName", "Denied", "branchId", hcm1))))
                .andExpect(status().isForbidden());

        MvcResult empRes = mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeCode", "EMP-" + suffix,
                                "fullName", "Nhân Viên " + suffix,
                                "phone", "0909000" + suffix.substring(0, 3).replaceAll("[^0-9]", "1"),
                                "email", "emp-" + suffix.toLowerCase() + "@example.invalid",
                                "jobTitle", "BARISTA",
                                "employmentType", "FULL_TIME",
                                "branchId", hcm1
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andReturn();
        Long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        assertTrue(empId > 0);

        mockMvc.perform(get("/api/admin/employees/" + empId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.employee_code").value("EMP-" + suffix))
                .andExpect(jsonPath("$.data.branch_code").value("HCM-01"));

        mockMvc.perform(put("/api/admin/employees/" + empId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Updated " + suffix))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.full_name").value("Updated " + suffix));

        mockMvc.perform(patch("/api/admin/employees/" + empId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "TERMINATED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("TERMINATED"));
    }

    @Test
    void staffAccountLifecycleDisabledLoginRejectionAndSelfLockGuard() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String empCode = "EMP-UA-" + suffix;
        Long hcm1 = jdbc.queryForObject("SELECT id FROM branches WHERE code = 'HCM-01'", Long.class);
        mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeCode", empCode,
                                "fullName", "Staff " + suffix,
                                "email", "staff-" + suffix.toLowerCase() + "@example.invalid",
                                "branchId", hcm1
                        ))))
                .andExpect(status().isOk());

        String username = "staff.e2e." + suffix.toLowerCase();
        String pass = "SynthPass#" + suffix;

        MvcResult userRes = mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "username", username,
                                "email", username + "@example.invalid",
                                "password", pass,
                                "employeeCode", empCode,
                                "role", "STORE_MANAGER",
                                "scopeBranch", "HCM-01"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(201))
                .andExpect(jsonPath("$.data.password_hash").doesNotExist())
                .andReturn();
        Long userId = objectMapper.readTree(userRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Active account can authenticate
        mockMvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", username, "password", pass))))
                .andExpect(status().isOk());

        // Disable account -> authentication rejected
        mockMvc.perform(patch("/api/admin/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "DISABLED"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("username", username, "password", pass))))
                .andExpect(status().is4xxClientError());

        // Self-lock protection for SUPER_ADMIN
        Long superId = jdbc.queryForObject("SELECT id FROM user_accounts WHERE username = 'test.superadmin'", Long.class);
        mockMvc.perform(patch("/api/admin/users/" + superId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "LOCKED"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void rolePermissionsSuperAdminProtectionSettingsAndAuditLogs() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String baristaToken = tokenFor("test.barista");

        // Privilege escalation denied for BARISTA
        mockMvc.perform(put("/api/admin/roles/BARISTA/permissions")
                        .header("Authorization", "Bearer " + baristaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("permissionCodes", List.of("SYSTEM.EDIT")))))
                .andExpect(status().isForbidden());

        // SUPER_ADMIN permissions protected even against SUPER_ADMIN mutation
        mockMvc.perform(put("/api/admin/roles/SUPER_ADMIN/permissions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("permissionCodes", List.of("ORDERS.VIEW")))))
                .andExpect(status().isForbidden());

        // Settings update writes audit log; hard delete blocked
        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("shippingFee", 15000))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.shippingFee").value(15000));

        mockMvc.perform(get("/api/admin/audit-logs?module=SYSTEM&action=SETTINGS_UPDATE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].action").value("SETTINGS_UPDATE"));

        mockMvc.perform(delete("/api/admin/users/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void targetedDefectRemediationVerifications() throws Exception {
        String adminToken = tokenFor("test.superadmin");
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        // DEF-01: branchCode HCM-01 resolves properly; non-existent branchId=1 returns 400; duplicate code returns 409
        mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeCode", "EMP-DEF-" + suffix,
                                "fullName", "Def Staff " + suffix,
                                "branchCode", "HCM-01"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.branch_code").value("HCM-01"));

        mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeCode", "EMP-DEF-" + suffix,
                                "fullName", "Dup Staff " + suffix,
                                "branchCode", "HCM-01"
                        ))))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeCode", "EMP-BAD-" + suffix,
                                "fullName", "Bad Branch " + suffix,
                                "branchId", 1
                        ))))
                .andExpect(status().isBadRequest());

        // DEF-04 & DEF-05: Settings contract includes storeName, address, brandSlogan, taxRate; blank address ignored; audit_logs sanitized
        mockMvc.perform(get("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.storeName").exists())
                .andExpect(jsonPath("$.data.address").exists())
                .andExpect(jsonPath("$.data.brandSlogan").exists())
                .andExpect(jsonPath("$.data.taxRate").exists());

        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "address", "",
                                "brandSlogan", "Slogan " + suffix
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.address").isNotEmpty())
                .andExpect(jsonPath("$.data.brandSlogan").value("Slogan " + suffix));

        // Restore default brandSlogan
        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "brandSlogan", "Hương vị trà và cà phê phong cách Pháp thanh lịch"
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/audit-logs?module=SYSTEM&action=SETTINGS_UPDATE&size=1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].after_data").exists());
    }
}
