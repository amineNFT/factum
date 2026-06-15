import json

CONTRACT = "contracts/fact_check_registry.py"

PAGE_HTML = "Breaking: city council approves new park budget for next fiscal year."


def _mock_page(direct_vm, body=PAGE_HTML):
    direct_vm.mock_web(r".*", {"status": 200, "body": body})


def test_starts_empty(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    assert contract.get_count() == 0
    assert contract.get_latest() == ""
    assert contract.get_all() == "[]"


def test_submit_stores_normalized_verdict(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    _mock_page(direct_vm)
    direct_vm.mock_llm(
        r".*impartial media fact-checker.*",
        json.dumps({"classification": "true", "justification": "Matches the public budget record."}),
    )

    contract.submit_claim("https://news.example.com/budget", "Council approved the park budget")

    assert contract.get_count() == 1
    record = json.loads(contract.get_latest())
    assert record["classification"] == "TRUE"  # normalized to upper enum
    assert record["status"] == "settled"
    assert record["appeals"] == 0
    assert record["id"] == 0
    assert record["url"] == "https://news.example.com/budget"


def test_label_alias_is_normalized(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    _mock_page(direct_vm)
    direct_vm.mock_llm(
        r".*impartial media fact-checker.*",
        json.dumps({"verdict": "partly_false", "reasoning": "Omits key context."}),
    )

    contract.submit_claim("https://news.example.com/x", "")
    record = json.loads(contract.get_latest())
    assert record["classification"] == "MISLEADING"


def test_rejects_bad_url(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    with direct_vm.expect_revert():
        contract.submit_claim("ftp://not-allowed", "x")


def test_appeal_reclassifies_and_increments(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    _mock_page(direct_vm)
    direct_vm.mock_llm(
        r".*impartial media fact-checker.*",
        json.dumps({"classification": "FALSE", "justification": "Contradicted by the source."}),
    )
    contract.submit_claim("https://news.example.com/claim", "some claim")
    assert json.loads(contract.get_latest())["classification"] == "FALSE"

    # On appeal the re-run returns a different (revised) verdict.
    direct_vm.clear_mocks()
    _mock_page(direct_vm)
    direct_vm.mock_llm(
        r".*impartial media fact-checker.*",
        json.dumps({"classification": "MISLEADING", "justification": "Has a kernel of truth."}),
    )
    contract.appeal(0)

    record = json.loads(contract.get_record(0))
    assert record["classification"] == "MISLEADING"
    assert record["status"] == "appealed"
    assert record["appeals"] == 1


def test_get_all_returns_json_array(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    _mock_page(direct_vm)
    direct_vm.mock_llm(
        r".*impartial media fact-checker.*",
        json.dumps({"classification": "SATIRE", "justification": "Clearly a parody outlet."}),
    )
    contract.submit_claim("https://satire.example.com/a", "")
    contract.submit_claim("https://satire.example.com/b", "")

    everything = json.loads(contract.get_all())
    assert isinstance(everything, list)
    assert len(everything) == 2
    assert everything[0]["classification"] == "SATIRE"
