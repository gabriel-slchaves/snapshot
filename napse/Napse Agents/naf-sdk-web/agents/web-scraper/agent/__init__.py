"""Web Scraper Agent using NAF SDK patterns."""

from naf_sdk.contracts import AgentSpec, AgentStatus
from naf_sdk.runtime import create_classify_and_act_graph

from .contracts import ScrapingTask, ScrapingResult
from .handlers.scrape_handler import handle_scrape_request


def classify_scraping_task(task: str) -> str:
    """Classify the scraping task type."""
    task_lower = task.lower()

    if "price" in task_lower or "product" in task_lower:
        return "product_scraping"
    elif "news" in task_lower or "article" in task_lower:
        return "news_scraping"
    elif "job" in task_lower or "vacancy" in task_lower:
        return "job_scraping"
    else:
        return "general_scraping"


def create_scraping_agent() -> AgentSpec:
    """Create the web scraping agent specification."""
    return AgentSpec(
        id="web-scraper-agent",
        name="Web Scraper Agent",
        description="Agente especializado em raspar dados de websites e extrair informações estruturadas",
        status=AgentStatus.ACTIVE,
    )


def create_scraping_workflow():
    """Create the classify-and-act workflow for web scraping."""
    handlers = {
        "product_scraping": handle_scrape_request,
        "news_scraping": handle_scrape_request,
        "job_scraping": handle_scrape_request,
        "general_scraping": handle_scrape_request,
    }

    return create_classify_and_act_graph(
        classifier=classify_scraping_task,
        handlers=handlers,
    )