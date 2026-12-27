"""Ensaio de transcrever.py e da parte `textos` de carga.py com servico falso e dado ficticio: python3 -m unittest discover -s scripts/carga-ligacoes-bitrix"""
import contextlib, gzip, hashlib, io, json, os, sqlite3, stat, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent))
import carga
import transcrever as t

FONE, NOME, FALA = "5511900000001", "Cliente Ficticio", "fala ficticia"


def mp3(segundos, marca=0):
    """Quadros MPEG-2 de 64 kbps e 24 kHz (0,024 s e 192 bytes cada), precedidos de um ID3 vazio."""
    quadro = bytes([0xFF, 0xF3, 0x84, 0xC4]) + bytes([marca]) * 188
    return b"ID3\x04\x00\x00\x00\x00\x00\x00" + quadro * round(segundos / 0.024)


class Servico(ThreadingHTTPServer):
    """`respostas`: status por ordem de chegada; acabou a lista, 200."""

    def __init__(self):
        self.pedidos, self.respostas, self.texto, self.palavras, self.trava = [], [], FALA, [], threading.Lock()
        super().__init__(("127.0.0.1", 0), Tratador)
        threading.Thread(target=self.serve_forever, daemon=True).start()


class Tratador(BaseHTTPRequestHandler):
    def do_POST(self):
        s, corpo = self.server, self.rfile.read(int(self.headers["Content-Length"]))
        with s.trava:
            s.pedidos.append((self.headers["xi-api-key"], corpo))
            status = s.respostas.pop(0) if s.respostas else 200
        if status == "cai":
            return self.connection.close()
        som = corpo[corpo.index(b"ID3"):corpo.rindex(b"\r\n--")]
        saida = json.dumps({"text": s.texto, "words": s.palavras, "audio_duration_secs": round(t.segundos_mp3(som), 3), "transcription_id": "x"}
                           if status == 200 else {"detail": {"status": "quota_exceeded" if status == 401 else "erro"}}).encode()
        self.send_response(status)
        self.send_header("Content-Length", str(len(saida)))
        if status == 429:
            self.send_header("Retry-After", "0")
        self.end_headers()
        self.wfile.write(saida)

    def log_message(self, *_):
        pass


class Ensaio(unittest.TestCase):
    so_amostra = False

    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.fonte = Path(self._dir.name)
        self.servico = Servico()
        self.addCleanup(self.servico.server_close)
        self.addCleanup(self.servico.shutdown)
        for alvo in (mock.patch.object(t, "URL", f"http://127.0.0.1:{self.servico.server_port}/"),
                     mock.patch.object(t, "ESPERAS_429", (0, 0)),
                     mock.patch.dict(os.environ, {"ELEVENLABS_API_KEY": "chave-falsa"})):
            alvo.start()
            self.addCleanup(alvo.stop)

    def origem(self, sons):
        """Uma ligacao por item: bytes do audio, ou None para ligacao sem som."""
        for p in ("estado", "bruto", "timeline/2026", "som"):
            (self.fonte / p).mkdir(parents=True, exist_ok=True)
        gzip.open(self.fonte / "bruto/usuarios.jsonl.gz", "wt").close()
        db = sqlite3.connect(self.fonte / "estado/anexos.sqlite")
        db.execute("create table anexos (file_id, caminho, bytes, sha256, status)")
        db.execute("create table ligacoes (id, call_id, call_type, call_start_date, call_duration, record_duration,"
                   " record_file_id, call_failed_code, portal_user_id, phone_number)")
        with open(self.fonte / "timeline/2026/01.jsonl", "w") as f:
            for n, som in enumerate(sons, 1):
                ref, arquivo = str(n), self.fonte / f"som/{FONE}_{n}.mp3"
                if som is not None:
                    arquivo.write_bytes(som)
                    db.execute("insert into anexos values (?,?,?,?,'ok')", (ref, str(arquivo), len(som), hashlib.sha256(som).hexdigest()))
                db.execute("insert into ligacoes values (?,?,'1',?,60,?,?,'200','1',?)", (
                    ref, f"c{n}", f"2026-01-{n:02d}T10:00:00", int(t.segundos_mp3(som)) if som else None, ref if som is not None else None, FONE))
                f.write(json.dumps({"origem": "ligacao", "id_origem": ref, "cliente_nome": NOME}) + "\n")
        db.commit()

    def rodar(self, *args):
        saida = io.StringIO()
        with contextlib.redirect_stdout(saida):
            codigo = t.main(["--fonte", str(self.fonte), *([] if self.so_amostra else ["--qualidade-aprovada"]), *args])
        for segredo in (FONE, NOME, FALA, "chave-falsa", "som/"):
            self.assertNotIn(segredo, saida.getvalue())
        return codigo, saida.getvalue()

    def linhas(self):
        db = sqlite3.connect(self.fonte / "transcricoes/registro.sqlite")
        return {r: (s, round(c or 0, 9), n) for r, s, c, n in db.execute("select ref, situacao, custo_usd, tentativas from por_ligacao")}

    def gasto(self):
        return sqlite3.connect(self.fonte / "transcricoes/registro.sqlite").execute("select sum(custo_usd) from audio").fetchone()[0]

    def custo(self, segundos):
        return round(segundos * t.PRECO_HORA / 3600, 9)

    def test_sem_gastar_nao_abre_rede_nem_pede_chave(self):
        self.origem([mp3(12), None, mp3(24, 1)])
        with mock.patch.dict(os.environ, {"ELEVENLABS_API_KEY": ""}):
            codigo, saida = self.rodar()
            with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
                self.rodar("--gastar", "--teto-usd", "1")
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
            self.rodar("--gastar")
        self.assertEqual((codigo, len(self.servico.pedidos)), (0, 0))
        self.assertIn("ligacoes com som   2", saida)

    def test_paga_uma_vez_por_audio_e_nunca_de_novo(self):
        self.origem([mp3(12), mp3(24, 1), mp3(12), None])  # a 1 e a 3 tem o mesmo som
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 0)
        self.assertEqual(self.linhas(), {"1": ("pronta", self.custo(12), 1), "3": ("pronta", self.custo(12), 1), "2": ("pronta", self.custo(24), 1)})
        self.assertAlmostEqual(self.gasto(), self.custo(36), 8)
        for chave, corpo in self.servico.pedidos:
            self.assertEqual(chave, "chave-falsa")
            self.assertNotIn(FONE.encode(), corpo)
            self.assertIn(b"scribe_v3", corpo)
        guardadas = list((self.fonte / "transcricoes/respostas").rglob("*.json.gz"))
        self.assertEqual([json.loads(gzip.open(g).read())["text"] for g in guardadas], [FALA, FALA])
        self.assertEqual({stat.S_IMODE(g.stat().st_mode) for g in guardadas}, {0o600})
        self.rodar("--gastar", "--teto-usd", "1")
        self.assertEqual(len(self.servico.pedidos), 2)

    def test_teto_vale_para_a_soma_mesmo_em_paralelo(self):
        self.origem([mp3(36, n) for n in range(20)])
        teto = self.custo(36) * 7.5
        codigo, saida = self.rodar("--gastar", "--teto-usd", str(teto), "--paralelo", "8")
        self.assertEqual((codigo, len(self.servico.pedidos)), (2, 7))
        self.assertIn("PARADO: teto", saida)
        self.assertLessEqual(self.gasto(), teto)
        self.rodar("--gastar", "--teto-usd", str(teto))
        self.assertEqual(len(self.servico.pedidos), 7)
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 0)
        self.assertEqual(len(self.servico.pedidos), 20)
        # Primeiro as mais recentes.
        self.assertEqual({r for r, _ in sorted(self.linhas().items(), key=lambda x: -int(x[0]))[:1]}, {"20"})

    def test_espera_quando_o_servico_pede(self):
        self.origem([mp3(12)])
        self.servico.respostas = [429, 429]
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 0)
        self.assertEqual(self.linhas()["1"], ("pronta", self.custo(12), 1))

    def test_cobranca_incerta_conta_e_so_repete_a_pedido(self):
        for falha in (500, "cai"):
            with self.subTest(falha=falha):
                self.setUp()
                self.origem([mp3(12)])
                self.servico.respostas = [falha]
                self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 1)
                self.assertEqual(self.linhas()["1"], ("incerta", self.custo(12), 1))
                self.rodar("--gastar", "--teto-usd", "1")
                self.assertEqual(len(self.servico.pedidos), 1)
                self.rodar("--gastar", "--teto-usd", "1", "--repetir-incertas")
                self.assertEqual(self.linhas()["1"], ("pronta", self.custo(24), 2))

    def test_chave_recusada_para_tudo_sem_custo(self):
        self.origem([mp3(12, n) for n in range(20)])
        self.servico.respostas = [401] * 20
        codigo, saida = self.rodar("--gastar", "--teto-usd", "1", "--paralelo", "1")
        self.assertEqual(codigo, 2)
        self.assertIn("recusou a chave", saida)
        self.assertLess(len(self.servico.pedidos), 4)
        self.assertEqual(self.gasto(), 0)

    def test_sem_conexao_nao_custa_e_desiste(self):
        self.origem([mp3(12, n) for n in range(25)])
        with mock.patch.object(t, "URL", "http://127.0.0.1:1/"):
            codigo, saida = self.rodar("--gastar", "--teto-usd", "1", "--paralelo", "1")
        self.assertEqual((codigo, self.gasto()), (2, 0))
        self.assertIn("falhas seguidas", saida)
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 0)

    def test_queda_no_meio_do_envio(self):
        self.origem([mp3(12), mp3(24, 1)])
        self.rodar()
        r = t.Registro(self.fonte / "transcricoes", t.PRECO_HORA, 1)
        self.assertTrue(r.reservar(hashlib.sha256(mp3(12)).hexdigest(), 12))
        r.db.close()
        codigo, saida = self.rodar("--gastar", "--teto-usd", "1")
        self.assertIn("1 envio(s) da rodada anterior", saida)
        self.assertEqual((codigo, len(self.servico.pedidos)), (0, 1))
        self.assertEqual(self.linhas(), {"1": ("incerta", self.custo(12), 1), "2": ("pronta", self.custo(24), 1)})

    def test_sem_fala_curta_e_arquivo_trocado(self):
        self.origem([mp3(12), mp3(0.5, 1), mp3(12, 2)])
        (self.fonte / f"som/{FONE}_3.mp3").write_bytes(mp3(600, 3))
        self.servico.texto = " "
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "1")[0], 1)
        self.assertEqual(self.linhas(), {"1": ("sem_fala", self.custo(12), 1), "2": ("curta", 0, 0), "3": ("recusada", 0, 0)})
        self.assertEqual(len(self.servico.pedidos), 1)

    def test_para_na_amostra_ate_o_dono_aprovar(self):
        self.so_amostra = True
        self.origem([mp3(12, n) for n in range(28)])
        self.servico.respostas = [500]  # a que falhou depois do envio tambem conta
        self.rodar("--gastar", "--teto-usd", "1", "--amostra", "8")
        self.assertEqual(len(self.servico.pedidos), 8)
        self.rodar("--gastar", "--teto-usd", "1")
        self.assertEqual(len(self.servico.pedidos), 20)
        codigo, saida = self.rodar("--gastar", "--teto-usd", "1")
        self.assertEqual((codigo, len(self.servico.pedidos)), (2, 20))
        self.assertIn("Mostre ao dono", saida)
        self.rodar("--gastar", "--teto-usd", "1", "--qualidade-aprovada")
        self.assertEqual(len(self.servico.pedidos), 28)

    def test_nao_aceita_mais_do_que_o_dono_autorizou(self):
        self.origem([mp3(12)])
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
            self.rodar("--gastar", "--teto-usd", "130.01")
        self.assertEqual(self.rodar("--gastar", "--teto-usd", "130")[0], 0)

    def test_uma_rodada_por_vez(self):
        self.origem([mp3(12)])
        (self.fonte / "transcricoes").mkdir()
        with t.uma_rodada_por_vez(self.fonte / "transcricoes"), self.assertRaises(SystemExit):
            self.rodar()

    def carregar(self, *args, recusa=""):
        """carga.py --parte textos contra um Hello de mentira, que so conhece as ligacoes 1 a 3 e recusa as de `recusa`."""
        guardado, teste = self.guardado, self

        class Hello:
            def rpc(self, nome, p_lote=None):
                if nome == "carga_bitrix_conferir_textos":
                    return carga.resumo_textos(list(guardado.values()))
                teste.assertEqual(nome, "carga_bitrix_textos")
                novas = [x for x in p_lote if x["ref"] in "123" and x["ref"] not in recusa and x["ref"] not in guardado]
                guardado.update({x["ref"]: x for x in novas})
                return {"recebidas": len(p_lote), "inseridas": len(novas), "sem_ligacao": [x["ref"] for x in p_lote if x["ref"] not in "123"],
                        "recusadas": [x["ref"] for x in p_lote if x["ref"] in recusa]}

        saida = io.StringIO()
        with mock.patch.object(carga, "Hello", Hello), mock.patch.object(sys, "argv", ["carga.py", "--fonte", str(self.fonte), "--parte", "textos", *args]), \
                contextlib.redirect_stdout(saida):
            codigo = carga.main()
        for segredo in (FONE, NOME, FALA):
            self.assertNotIn(segredo, saida.getvalue())
        return codigo, saida.getvalue()

    def test_leva_os_textos_prontos_ao_hello(self):
        self.guardado = {}
        self.origem([mp3(12), mp3(24, 1), mp3(12)])  # a 1 e a 3 tem o mesmo som
        self.assertEqual(self.carregar("--gravar")[0], 2)  # nada transcrito ainda
        self.servico.palavras = [{"text": "Bom dia.", "start": 0, "end": 1, "speaker_id": "speaker_0"}, {"text": "Oi.", "start": 1.2, "end": 1.5, "speaker_id": "speaker_1"}]
        self.rodar("--gastar", "--teto-usd", "1")
        codigo, saida = self.carregar()
        self.assertEqual((codigo, self.guardado), (0, {}))
        self.assertIn("simulacao", saida)
        codigo, saida = self.carregar("--gravar")
        self.assertIn("igual a origem", saida)
        self.assertEqual((codigo, sorted(self.guardado)), (0, ["1", "2", "3"]))
        self.assertEqual(self.guardado["1"]["trechos"], [["speaker_0", "Bom dia.", 0, 1], ["speaker_1", "Oi.", 1.2, 1.5]])
        self.assertEqual(self.guardado["1"]["audio_sha256"], self.guardado["3"]["audio_sha256"])
        self.assertIn("0 novos, 3 ja estavam", self.carregar("--gravar")[1])

    def test_texto_sem_ligacao_no_hello_e_resposta_estragada_aparecem(self):
        self.guardado = {}
        self.origem([mp3(12), mp3(24, 1), mp3(36, 2), mp3(48, 3)])
        self.rodar("--gastar", "--teto-usd", "1")
        sha = hashlib.sha256(mp3(24, 1)).hexdigest()
        (self.fonte / f"transcricoes/respostas/{sha[:2]}/{sha}.json.gz").write_bytes(b"x")
        codigo, saida = self.carregar("--gravar")
        self.assertEqual((codigo, sorted(self.guardado)), (1, ["1", "3"]))
        self.assertIn("ligacao 4: sem ligacao no Hello", saida)
        self.assertIn("ligacao 2: resposta guardada nao abre", saida)

    def test_texto_que_o_banco_recusa_aparece_e_nao_para_os_outros(self):
        self.guardado = {}
        self.origem([mp3(12), mp3(24, 1), mp3(36, 2)])
        self.rodar("--gastar", "--teto-usd", "1")
        codigo, saida = self.carregar("--gravar", recusa="2")
        self.assertEqual((codigo, sorted(self.guardado)), (1, ["1", "3"]))
        self.assertIn("ligacao 2: texto recusado pelo banco", saida)
        self.assertIn("2 novos, 0 ja estavam", saida)

    def test_montar_trechos_como_na_edge(self):
        # Os mesmos casos de supabase/functions/transcribe-recording/__tests__/transcricao.test.ts.
        self.assertEqual(carga.montar_trechos({"text": " tudo junto ", "words": []}), [["Speaker", "tudo junto", 0, 0]])
        self.assertEqual(carga.montar_trechos({"text": "", "words": None}), [])
        self.assertEqual(carga.montar_trechos({"words": [{"text": "a", "start": 1, "end": 2}, {"text": " "}, {"text": "b", "start": 3, "end": 4}]}), [["Speaker", "a b", 1, 4]])

    def test_duracao_medida(self):
        self.assertAlmostEqual(t.segundos_mp3(mp3(60)), 60, 2)
        self.assertEqual(t.segundos_mp3(b""), 0)


if __name__ == "__main__":
    unittest.main()
