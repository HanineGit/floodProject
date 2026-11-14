from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Strict(BaseModel):
    """Entrées : mode strict et champs inconnus refusés (section 12.7)."""

    model_config = ConfigDict(strict=True, extra="forbid", str_strip_whitespace=True)


class Connexion(Strict):
    email: EmailStr = Field(max_length=254)
    mot_de_passe: str = Field(min_length=1, max_length=128)


class UtilisateurPublic(BaseModel):
    email: str
    role: str


class JetonAcces(BaseModel):
    access_token: str
    token_type: str = "bearer"  # noqa: S105 (type de jeton OAuth 2, pas un secret)
    expire_dans: int  # secondes
    utilisateur: UtilisateurPublic
