package com.reve.shop.config;

import org.springframework.beans.BeansException;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.EnvironmentAware;
import org.springframework.core.Ordered;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Set;
import java.util.regex.Pattern;

@Component
public class DatabaseIdentityGuard implements BeanPostProcessor, EnvironmentAware, Ordered {

    public static final String ALLOWED_TEST_DB = "reve_shop_v2_test";
    public static final Set<String> PROTECTED_HISTORICAL_DBS = Set.of(
            "reve_shop_v2_repair_test",
            "reve_shop_v2",
            "reve_simulation_test",
            "reve_shop",
            "reve_shop_test",
            "postgres"
    );
    private static final Pattern ALLOWED_TEST_URL_PATTERN = Pattern.compile(
            "^jdbc:postgresql://(localhost|127\\.0\\.0\\.1):5432/" + ALLOWED_TEST_DB + "(\\?.*)?$"
    );

    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    @Override
    public Object postProcessBeforeInitialization(Object bean, String beanName) throws BeansException {
        if (bean instanceof DataSource ds && isTestGuardActive(environment)) {
            String url = environment.getProperty("spring.datasource.url");
            String username = environment.getProperty("spring.datasource.username");
            String password = environment.getProperty("spring.datasource.password");
            validateTestConfiguration(url, username, password, environment.getActiveProfiles());
            verifyLiveConnectionIdentity(ds);
        }
        return bean;
    }

    public static boolean isTestGuardActive(Environment env) {
        if (env == null) return false;
        boolean testProfile = Arrays.stream(env.getActiveProfiles())
                .anyMatch(p -> "test".equalsIgnoreCase(p));
        boolean flag = Boolean.parseBoolean(env.getProperty("reve.safety.enforce-test-guard", "false"));
        return testProfile || flag;
    }

    public static void validateTestConfiguration(String url, String username, String password, String[] activeProfiles) {
        boolean hasTestProfile = activeProfiles != null && Arrays.stream(activeProfiles)
                .anyMatch(p -> "test".equalsIgnoreCase(p));
        if (!hasTestProfile) {
            throw new IllegalStateException("SAFETY_GUARD: 'test' profile must be active for integration test execution.");
        }
        if (url == null || url.isBlank()) {
            throw new IllegalStateException("SAFETY_GUARD: Missing TEST_DATASOURCE_URL / spring.datasource.url.");
        }
        if (username == null || username.isBlank()) {
            throw new IllegalStateException("SAFETY_GUARD: Missing TEST_DATASOURCE_USERNAME / spring.datasource.username.");
        }
        if (password == null || password.isBlank()) {
            throw new IllegalStateException("SAFETY_GUARD: Missing TEST_DATASOURCE_PASSWORD / spring.datasource.password.");
        }
        if ("postgres".equalsIgnoreCase(username.trim())) {
            throw new IllegalStateException("SAFETY_GUARD: Superuser 'postgres' is prohibited for integration tests.");
        }
        String trimmedUrl = url.trim();
        if (!ALLOWED_TEST_URL_PATTERN.matcher(trimmedUrl).matches()) {
            throw new IllegalStateException("SAFETY_GUARD: Datasource URL must target localhost/127.0.0.1:5432/" + ALLOWED_TEST_DB);
        }
        String dbPart = trimmedUrl.substring(trimmedUrl.lastIndexOf('/') + 1);
        int qIdx = dbPart.indexOf('?');
        if (qIdx >= 0) dbPart = dbPart.substring(0, qIdx);
        if (PROTECTED_HISTORICAL_DBS.contains(dbPart.toLowerCase())) {
            throw new IllegalStateException("SAFETY_GUARD: Refusing protected historical database in URL: " + dbPart);
        }
    }

    public static void assertNotProtectedDatabase(String actualDb) {
        if (actualDb == null || actualDb.isBlank() || PROTECTED_HISTORICAL_DBS.contains(actualDb.trim().toLowerCase())) {
            throw new IllegalStateException("SAFETY_GUARD: Operation blocked on protected database: " + actualDb);
        }
    }

    public static void verifyLiveConnectionIdentity(DataSource ds) {
        try (Connection conn = ds.getConnection()) {
            conn.setReadOnly(true);
            try (PreparedStatement ps = conn.prepareStatement(
                    "SELECT current_database(), current_user, u.usesuper FROM pg_user u WHERE u.usename = current_user");
                 ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new IllegalStateException("SAFETY_GUARD: Unable to verify PostgreSQL database identity.");
                }
                String db = rs.getString(1);
                String user = rs.getString(2);
                boolean isSuper = rs.getBoolean(3);
                if (!ALLOWED_TEST_DB.equals(db)) {
                    throw new IllegalStateException("SAFETY_GUARD: Expected database '" + ALLOWED_TEST_DB + "' but connected to '" + db + "'.");
                }
                if (isSuper || "postgres".equalsIgnoreCase(user)) {
                    throw new IllegalStateException("SAFETY_GUARD: Connected database user '" + user + "' must not be superuser.");
                }
            }
        } catch (SQLException e) {
            throw new IllegalStateException("SAFETY_GUARD: Failed to verify test database identity: " + e.getMessage(), e);
        }
    }
}
