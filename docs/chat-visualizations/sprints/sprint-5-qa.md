# Sprint 5 — QA, Documentation & Delivery

**Status:** Proposed  
**Goal:** Final verification and user documentation.

## Scope
- End-to-end testing of the AI+Chart loop.
- Performance audit.
- Final documentation updates.

## Tasks
1. **End-to-End Test Case**: "As a user, I ask for a summary of my finances, and the AI provides text + a Health Score + a Sankey chart."
2. **Performance Audit**: Ensure that adding charts to the chat doesn't significantly degrade scroll performance or memory usage.
3. **Documentation**: Update `README.md` and `PROJECT_SUMMARY.md` with the new AI visualization capabilities.
4. **Final Bug Scrub**: Fix any layout glitches in specific browsers or screen sizes.

## Acceptance Criteria
- Full "Summary" flow works without errors.
- Lighthouse performance score for the chat page remains stable.
- All documentation reflects the new features.

## Verification
```bash
# Run full test suite
npm test
# Build for production
npm run build
```
