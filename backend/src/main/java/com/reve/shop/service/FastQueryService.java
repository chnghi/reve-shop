package com.reve.shop.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class FastQueryService {

    private final JdbcTemplate jdbc;

    public FastQueryService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Returns fast estimated row count from pg_class.reltuples (<1ms) for huge tables
     * when no WHERE filters are applied, avoiding full table scans on millions of rows.
     */
    public long estimatedRowCount(String tableName) {
        Long est = jdbc.queryForObject(
                "SELECT GREATEST(reltuples, 0)::bigint FROM pg_class WHERE relname = ?",
                Long.class,
                tableName
        );
        return est == null ? 0L : est;
    }
}
