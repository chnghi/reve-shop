package com.reve.shop;

import com.reve.shop.config.DatabaseIdentityGuard;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class DatabaseIdentityGuardTests {

    private static final String VALID_URL = "jdbc:postgresql://localhost:5432/reve_shop_v2_test";

    @Test
    void acceptsValidIsolatedTestConfig() {
        assertDoesNotThrow(() -> DatabaseIdentityGuard.validateTestConfiguration(
                VALID_URL, "reve_test_app", "test-secret", new String[]{"test"}
        ));
    }

    @Test
    void rejectsHistoricalAndUnknownDatabases() {
        for (String db : new String[]{
                "reve_shop_v2_repair_test", "reve_shop_v2", "reve_simulation_test", "reve_shop", "reve_shop_test", "other_db"
        }) {
            assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                    "jdbc:postgresql://localhost:5432/" + db, "reve_test_app", "test-secret", new String[]{"test"}
            ), "Must reject " + db);
        }
    }

    @Test
    void rejectsWrongHostPortAndProfileAndSuperuser() {
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                "jdbc:postgresql://10.0.0.5:5432/reve_shop_v2_test", "reve_test_app", "test-secret", new String[]{"test"}
        ));
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                VALID_URL, "reve_test_app", "test-secret", new String[]{"local"}
        ));
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                VALID_URL, "postgres", "test-secret", new String[]{"test"}
        ));
    }

    @Test
    void rejectsMissingCredentialsOrUrl() {
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                "", "reve_test_app", "test-secret", new String[]{"test"}
        ));
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                VALID_URL, "", "test-secret", new String[]{"test"}
        ));
        assertThrows(IllegalStateException.class, () -> DatabaseIdentityGuard.validateTestConfiguration(
                VALID_URL, "reve_test_app", "", new String[]{"test"}
        ));
    }

    @Test
    void runnersDefaultToFalseInMainAndTestConfigs() throws Exception {
        String mainYml = Files.readString(Path.of("src/main/resources/application.yml"));
        String testYml = Files.readString(Path.of("src/test/resources/application-test.yml"));
        assertTrue(mainYml.contains("activate-demo-accounts: ${BOOTSTRAP_DEMO_ACCOUNTS:false}"));
        assertTrue(mainYml.contains("test-orders: ${SEED_TEST_ORDERS:false}"));
        assertTrue(testYml.contains("activate-demo-accounts: false"));
        assertTrue(testYml.contains("test-orders: false"));
        assertFalse(testYml.contains("reve_shop_v2_repair_test"));

        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("test");
        assertTrue(DatabaseIdentityGuard.isTestGuardActive(env));
    }
}
