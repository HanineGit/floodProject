from typing import Literal

from pydantic import BaseModel


class EtatSante(BaseModel):
    statut: Literal["ok", "degrade"]
    base_de_donnees: Literal["ok", "indisponible"]
    version: str
