package com.reve.shop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ReveShopApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAdmin(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/admin/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token").isNotEmpty())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("token").asText();
    }

    @Test
    void contextLoadsAndStorefrontPublicEndpointsWork() throws Exception {
        mockMvc.perform(get("/api/v1/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));

        mockMvc.perform(get("/api/v1/products?page=0&size=5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isArray());
    }

    @Test
    void adminLoginRbacScopeAndNoDeleteEnforced() throws Exception {
        String adminToken = loginAdmin("admin", "reve123456");

        // SUPER_ADMIN can view dashboard & orders
        mockMvc.perform(get("/api/admin/bi/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/orders?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").isNumber());

        // No hard delete even for SUPER_ADMIN
        mockMvc.perform(delete("/api/admin/orders/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // BARISTA (hung.nguyen) cannot view dashboard
        String baristaToken = loginAdmin("hung.nguyen", "reve123456");
        mockMvc.perform(get("/api/admin/bi/dashboard")
                        .header("Authorization", "Bearer " + baristaToken))
                .andExpect(status().isForbidden());

        // STORE_MANAGER of HCM-01 (khoi.vu) cannot query HN-01 orders
        String hcmManagerToken = loginAdmin("khoi.vu", "reve123456");
        mockMvc.perform(get("/api/admin/orders?branchCode=HN-01")
                        .header("Authorization", "Bearer " + hcmManagerToken))
                .andExpect(status().isForbidden());

        // 3-layer inventory stock & customers pagination work
        mockMvc.perform(get("/api/admin/inventory/stock?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items").isArray());

        mockMvc.perform(get("/api/admin/customers?page=0&size=5")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalItems").value(greaterThanOrEqualTo(30000)));
    }
}
