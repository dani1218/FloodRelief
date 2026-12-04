import json
import pytest
from unittest.mock import patch
from .model_adapter import (
    ExtractionError,
    _report_schema,
    extract,
    extract_report,
)
from .models import ReportFacts
from .test_reports import report_facts

class FakeResponse:
    def __init__(self,data):self.data=data
    def raise_for_status(self):pass
    def json(self):return self.data

class FakeClient:
    def __init__(self,response):self.response=response;self.calls=[]
    async def __aenter__(self):return self
    async def __aexit__(self,*args):pass
    async def post(self,*args,**kwargs):self.calls.append((args,kwargs));return self.response

@pytest.mark.asyncio
async def test_only_provider_reported_usage_and_measured_duration(monkeypatch):
    monkeypatch.setenv('OPENAI_API_KEY','test-key')
    monkeypatch.setenv('OPENAI_MODEL','configured-model')
    monkeypatch.delenv('GEMINI_API_KEY',raising=False)
    response=FakeResponse({'model':'provider-returned-model','choices':[{'message':{'content':'{"families":1320,"priceKg":null,"stockKg":null,"campCapacities":null}'}}],'usage':{'prompt_tokens':123,'completion_tokens':17,'total_tokens':140}})
    with patch('backend.model_adapter.httpx.AsyncClient',return_value=FakeClient(response)):
        facts,call=await extract('We have 1320 families',['C-01'],1,'update:1')
    assert facts.families==1320
    assert call.model=='provider-returned-model'
    assert (call.inputTokens,call.outputTokens,call.totalTokens)==(123,17,140)
    assert call.durationMs is not None and call.durationMs>=0

@pytest.mark.asyncio
async def test_missing_usage_is_never_estimated(monkeypatch):
    monkeypatch.setenv('OPENAI_API_KEY','test-key')
    monkeypatch.setenv('OPENAI_MODEL','configured-model')
    monkeypatch.delenv('GEMINI_API_KEY',raising=False)
    response=FakeResponse({'choices':[{'message':{'content':'{"families":null,"priceKg":1.2,"stockKg":null,"campCapacities":null}'}}]})
    with patch('backend.model_adapter.httpx.AsyncClient',return_value=FakeClient(response)):
        facts,call=await extract('Price is 1.2 USD/kg',[],1,'initial')
    assert facts.priceKg==1.2
    assert call.inputTokens is None and call.outputTokens is None and call.totalTokens is None

@pytest.mark.asyncio
async def test_unconfigured_provider_never_calls_network(monkeypatch):
    monkeypatch.delenv('OPENAI_API_KEY',raising=False)
    monkeypatch.delenv('OPENAI_MODEL',raising=False)
    monkeypatch.delenv('GEMINI_API_KEY',raising=False)
    with pytest.raises(ExtractionError):await extract('hello',[],1,'initial')

@pytest.mark.asyncio
async def test_gemini_uses_provider_reported_usage_and_model(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY','test-gemini-key')
    monkeypatch.setenv('GEMINI_MODEL','gemini-test-model')
    monkeypatch.delenv('OPENAI_API_KEY',raising=False)
    response=FakeResponse({'modelVersion':'gemini-test-model-001','candidates':[{'content':{'parts':[{'text':'{"families":1320,"priceKg":null,"stockKg":null,"campCapacities":[{"campId":"C-01","capacity":1200}]}'}]}}],'usageMetadata':{'promptTokenCount':101,'candidatesTokenCount':19,'totalTokenCount':120}})
    fake_client=FakeClient(response)
    with patch('backend.model_adapter.httpx.AsyncClient',return_value=fake_client):
        facts,call=await extract('We have 1320 families',['C-01'],2,'update:1')
    assert facts.families==1320
    assert facts.campCapacities=={'C-01':1200}
    assert call.model=='gemini-test-model-001'
    assert (call.inputTokens,call.outputTokens,call.totalTokens)==(101,19,120)
    assert call.durationMs is not None and call.durationMs>=0
    args,kwargs=fake_client.calls[0]
    assert args[0].endswith('/models/gemini-test-model:generateContent')
    assert kwargs['headers']=={'x-goog-api-key':'test-gemini-key'}

@pytest.mark.asyncio
async def test_gemini_missing_usage_is_never_estimated(monkeypatch):
    monkeypatch.setenv('GEMINI_API_KEY','test-gemini-key')
    monkeypatch.delenv('OPENAI_API_KEY',raising=False)
    response=FakeResponse({'candidates':[{'content':{'parts':[{'text':'{"families":null,"priceKg":1.2,"stockKg":null,"campCapacities":null}'}]}}]})
    with patch('backend.model_adapter.httpx.AsyncClient',return_value=FakeClient(response)):
        facts,call=await extract('Price is 1.2 USD/kg',[],1,'initial')
    assert facts.priceKg==1.2
    assert call.inputTokens is None and call.outputTokens is None and call.totalTokens is None


def test_report_schemas_use_provider_specific_types():
    gemini_schema = _report_schema(ReportFacts, gemini=True)
    openai_schema = _report_schema(ReportFacts, gemini=False)

    assert gemini_schema["type"] == "OBJECT"
    assert gemini_schema["properties"]["camps"]["type"] == "ARRAY"
    assert gemini_schema["properties"]["camps"]["items"]["type"] == "OBJECT"
    assert (
        gemini_schema["properties"]["camps"]["items"]["properties"]["capacity"][
            "type"
        ]
        == "INTEGER"
    )
    assert gemini_schema["properties"]["camps"]["items"]["properties"]["capacity"][
        "nullable"
    ]
    assert openai_schema["type"] == "object"
    assert openai_schema["properties"]["camps"]["type"] == ["array", "null"]
    assert openai_schema["properties"]["camps"]["items"]["type"] == "object"


@pytest.mark.asyncio
async def test_gemini_report_extraction_preserves_facts_and_reported_usage(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-test-model")
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    output = report_facts()
    response = FakeResponse(
        {
            "modelVersion": "gemini-test-model-001",
            "candidates": [
                {"content": {"parts": [{"text": json.dumps(output)}]}}
            ],
            "usageMetadata": {
                "promptTokenCount": 500,
                "candidatesTokenCount": 100,
                "totalTokenCount": 600,
            },
        }
    )
    fake_client = FakeClient(response)

    with patch(
        "backend.model_adapter.httpx.AsyncClient", return_value=fake_client
    ):
        facts, call = await extract_report("Complete field report", 1)

    assert facts.families == 2
    assert facts.camps[0].capacity == 8
    assert facts.vehicles[0].type == "Truck"
    assert call.model == "gemini-test-model-001"
    assert (call.inputTokens, call.outputTokens, call.totalTokens) == (500, 100, 600)
    assert call.durationMs is not None and call.durationMs >= 0
    request = fake_client.calls[0][1]["json"]
    assert request["generationConfig"]["responseSchema"]["type"] == "OBJECT"
    assert request["generationConfig"]["responseSchema"]["properties"]["camps"][
        "type"
    ] == "ARRAY"
