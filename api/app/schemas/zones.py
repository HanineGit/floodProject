from pydantic import BaseModel


class Zone(BaseModel):
    code: str
    nom: str
    modules: list[str]
    description: str | None
    emprise: tuple[float, float, float, float]  # ouest, sud, est, nord : pour centrer la carte
