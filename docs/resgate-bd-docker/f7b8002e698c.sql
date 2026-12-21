-- Resgatado de volume Docker orfao (esquema f7b8002e698c); NAO e migration.
-- Itens: FUNCTION:http_collect_response
-- Bancos de origem (exemplos): 03aa9dd0ed78/hello, 88c0d4a26413/hello, 86c133f9290e/hello, 0d968773caf7/hello, 85e276b810bc/hello (+8)

CREATE FUNCTION net.http_collect_response(request_id bigint, async boolean DEFAULT true, timeout_milliseconds integer DEFAULT 5000) RETURNS record
    LANGUAGE sql
    AS $$
        select status_code, content_type, headers, content, timed_out, error_msg
        from net._http_response where id = request_id $$;
