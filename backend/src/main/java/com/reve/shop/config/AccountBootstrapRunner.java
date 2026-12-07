package com.reve.shop.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "reve.bootstrap", name = "activate-demo-accounts", havingValue = "true")
public class AccountBootstrapRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AccountBootstrapRunner.class);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;

    @Value("${reve.bootstrap.activate-demo-accounts:true}")
    private boolean activateDemoAccounts;

    @Value("${reve.bootstrap.demo-admin-password:reve123456}")
    private String demoAdminPassword;

    public AccountBootstrapRunner(JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!activateDemoAccounts) {
            return;
        }
        DatabaseIdentityGuard.assertNotProtectedDatabase(
                jdbc.queryForObject("SELECT current_database()", String.class)
        );
        Integer disabledCount = jdbc.queryForObject(
                "SELECT count(*) FROM user_accounts WHERE account_type = 'EMPLOYEE' AND status = 'DISABLED'",
                Integer.class
        );
        if (disabledCount != null && disabledCount > 0) {
            String bcryptHash = passwordEncoder.encode(demoAdminPassword);
            int updated = jdbc.update(
                    """
                    UPDATE user_accounts
                    SET password_hash = ?, status = 'ACTIVE'
                    WHERE account_type = 'EMPLOYEE' AND status = 'DISABLED'
                    """,
                    bcryptHash
            );
            log.info("Activated {} employee demo accounts in user_accounts with BCrypt password.", updated);
        }
    }
}
