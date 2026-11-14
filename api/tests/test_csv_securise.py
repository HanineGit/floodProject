from app.services.csv_securise import generer_csv, neutraliser


def test_formules_neutralisees() -> None:
    for piege in ('=HYPERLINK("http://x")', "+1+1", "-2", "@SUM(A1)", "\tcmd"):
        assert neutraliser(piege).startswith("'")


def test_valeurs_normales_intactes() -> None:
    assert neutraliser("Bonamoussadi") == "Bonamoussadi"
    assert neutraliser(-3.5) == -3.5  # les nombres restent des nombres


def test_csv_excel_francais() -> None:
    contenu = generer_csv(["a", "b"], [["=1+1", 2]])
    assert contenu.startswith("﻿")
    assert "'=1+1;2" in contenu
