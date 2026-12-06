// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {Test} from "forge-std/Test.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {RaylsAccessManagerV1} from "../../../privateHub/AccessControl/RaylsAccessManagerV1.sol";
import {TokenRegistryV1} from "../../../privateHub/TokenRegistry/TokenRegistryV1.sol";
import {TokenFreezeManagerV1} from "../../../privateHub/TokenRegistry/modules/TokenFreezeManager/TokenFreezeManagerV1.sol";
import {EnygmaDvpIntegration} from "../../../rayls-protocol/Enygma/Enygma-Payments/EnygmaDvpIntegration.sol";
import {EnygmaV1} from "../../../rayls-protocol/Enygma/Enygma-Payments/EnygmaV1.sol";
import {IDvp} from "../../../rayls-protocol/interfaces/IDvp.sol";
import {IEnygmaDvpIntegration} from "../../../rayls-protocol/interfaces/IEnygmaDvpIntegration.sol";
import {IEnygmaDepositToDvpVerifierk2} from "../../../rayls-protocol/interfaces/IEnygmaDepositToDvpVerifierk2.sol";

// The downstream counter is a test double, NOT a real DvP vault or balance.
contract QuestDepositRecorder {
    mapping(uint256 => uint256) public deposits;
    function depositEnygma(uint256 vault, uint256) external returns (bool) {
        deposits[vault]++;
        return true;
    }
}
contract QuestPolicyDvPTest is Test {
    TokenRegistryV1 registry;
    RaylsAccessManagerV1 manager;
    TokenFreezeManagerV1 policy;
    QuestDepositRecorder recorder;
    EnygmaDvpIntegration bx;
    EnygmaDvpIntegration cx;
    EnygmaDvpIntegration by;
    bytes32 constant X = keccak256("synthetic-token-X");
    bytes32 constant Y = keccak256("synthetic-token-Y");
    uint256 constant B = 200;
    uint256 constant C = 300;
    function setUp() public {
        address endpoint = makeAddr("endpoint-stub");
        vm.etch(endpoint, hex"fe");
        vm.mockCall(endpoint, bytes(""), abi.encode(bytes32(0)));
        manager = RaylsAccessManagerV1(address(new ERC1967Proxy(address(new RaylsAccessManagerV1()), abi.encodeCall(RaylsAccessManagerV1.initialize,(address(this))))));
        registry = TokenRegistryV1(address(new ERC1967Proxy(address(new TokenRegistryV1()),abi.encodeCall(TokenRegistryV1.initialize,(endpoint,address(manager))))));
        policy = TokenFreezeManagerV1(address(new ERC1967Proxy(address(new TokenFreezeManagerV1()),abi.encodeCall(TokenFreezeManagerV1.initialize,(endpoint,address(registry),address(manager))))));
        registry.setTokenFreezeManager(address(policy));
        recorder = new QuestDepositRecorder();
        bx = integration(X,B,1);
        cx = integration(X,C,2);
        by = integration(Y,B,3);
    }
    function integration(bytes32 token,uint256 chain,uint256 vault) internal returns(EnygmaDvpIntegration target) {
        address enygma = makeAddr(string.concat("enygma",vm.toString(vault)));
        address verifier = makeAddr(string.concat("verifier",vm.toString(vault)));
        vm.etch(enygma,hex"fe");
        vm.etch(verifier,hex"fe");
        vm.mockCall(enygma,abi.encodeWithSignature("tokenRegistryContract()"),abi.encode(address(registry)));
        vm.mockCall(enygma,abi.encodeWithSignature("resourceId()"),abi.encode(token));
        vm.mockCall(enygma,abi.encodeWithSignature("ownerChainId()"),abi.encode(chain));
        vm.mockCall(enygma,abi.encodeWithSelector(EnygmaV1.dvpValidateTransferInputs.selector),"");
        vm.mockCall(enygma,abi.encodeWithSelector(EnygmaV1.dvpFinalisePendingTransactions.selector),"");
        vm.mockCall(enygma,abi.encodeWithSelector(EnygmaV1.dvpAddPendingTransaction.selector),"");
        vm.mockCall(enygma,abi.encodeWithSelector(EnygmaV1.dvpSendEvents.selector),"");
        vm.mockCall(enygma,abi.encodeWithSelector(EnygmaV1.dvpSetLastblockNumPending.selector),"");
        vm.mockCall(verifier,abi.encodeWithSelector(IEnygmaDepositToDvpVerifierk2.verifyProof.selector),abi.encode(true));
        target = new EnygmaDvpIntegration(enygma,address(this));
        target.addDvp(address(recorder)); target.setVaultId(vault); target.addDepositToDvpVerifier(verifier,2);
    }
    function submit(EnygmaDvpIntegration target,uint256 tag) internal returns(bool) {
        IEnygmaDvpIntegration.WithdrawOrDepositProof memory p;
        p.public_signal = new uint256[](19);
        p.public_signal[18]=tag;
        return target.depositToDvp(p,new bytes[](0),"");
    }
    function test_selectivePolicyChangesDepositEntryPoint() public {
        uint256[] memory selected = new uint256[](1); selected[0]=B;
        assertTrue(submit(bx,1)); assertTrue(submit(cx,2)); assertTrue(submit(by,3));
        assertEq(recorder.deposits(1),1); assertEq(recorder.deposits(2),1); assertEq(recorder.deposits(3),1);
        emit log_string("BASELINE: three native deposit entry calls reached recorder");
        registry.freezeToken(X,selected);
        assertTrue(registry.isTokenFrozenForParticipant(X,B));
        assertFalse(registry.isTokenFrozenForParticipant(X,C));
        assertFalse(registry.isTokenFrozenForParticipant(Y,B));
        vm.expectRevert(EnygmaDvpIntegration.EnygmaDvpIntegration__TokenFrozen.selector);
        submit(bx,4);
        assertEq(recorder.deposits(1),1);
        assertTrue(submit(cx,5)); assertTrue(submit(by,6));
        assertEq(recorder.deposits(2),2); assertEq(recorder.deposits(3),2);
        emit log_string("RESTRICTION: B/X rejected; C/X and B/Y reached recorder");
        registry.unfreezeToken(X,selected);
        assertFalse(registry.isTokenFrozenForParticipant(X,B));
        assertTrue(submit(bx,7)); assertEq(recorder.deposits(1),2);
        emit log_string("RESTORATION: B/X reached recorder again");
    }
    function test_roleRestrictedPolicyChangeAndRestoration() public {
        uint64 role = 1234; // synthetic research role, not a deployed role ID
        address officer = makeAddr("synthetic-compliance-officer");
        address ordinary = makeAddr("ordinary-participant");
        bytes4[] memory selectors = new bytes4[](2);
        selectors[0] = registry.freezeToken.selector;
        selectors[1] = registry.unfreezeToken.selector;
        uint64[] memory roles = new uint64[](1); roles[0]=role;
        manager.addFunctionAllowedRoles(address(registry),selectors,roles);
        manager.grantRole(role,officer,0);
        uint256[] memory selected = new uint256[](1); selected[0]=B;
        vm.prank(ordinary);
        vm.expectRevert();
        registry.freezeToken(X,selected);
        assertFalse(registry.isTokenFrozenForParticipant(X,B));
        assertTrue(submit(bx,10));
        vm.prank(officer);
        registry.freezeToken(X,selected);
        vm.expectRevert(EnygmaDvpIntegration.EnygmaDvpIntegration__TokenFrozen.selector);
        submit(bx,11);
        assertEq(recorder.deposits(1),1);
        vm.prank(ordinary);
        vm.expectRevert();
        registry.unfreezeToken(X,selected);
        assertTrue(registry.isTokenFrozenForParticipant(X,B));
        vm.prank(officer);
        registry.unfreezeToken(X,selected);
        assertTrue(submit(bx,12));
        assertEq(recorder.deposits(1),2);
        emit log_string("ROLE: ordinary policy changes rejected; configured officer restriction/restoration executed");
    }
}