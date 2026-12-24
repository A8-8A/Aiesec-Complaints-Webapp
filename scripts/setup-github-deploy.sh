#!/bin/bash
# Run once in Google Cloud Shell by the project's owner. Lets this GitHub repository, and no other,
# deploy the site, the database rules and the indexes. It creates no key and cannot read complaints.
PROJECT=aiesec-complain
NUMBER=444577601111
REPO_ID=1510090542 # A8-8A/Aiesec-Complaints-Webapp
ACCOUNT="github-deploy@$PROJECT.iam.gserviceaccount.com"

gcloud config set project "$PROJECT"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com serviceusage.googleapis.com
gcloud iam service-accounts create github-deploy --display-name="GitHub deploy"
gcloud iam workload-identity-pools create github --location=global --display-name="GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc complaints-repo --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="assertion.repository_id == '$REPO_ID'"
sleep 15 # New accounts take a moment to become usable.
for ROLE in firebasehosting.admin firebaserules.admin datastore.indexAdmin serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$ACCOUNT" --role="roles/$ROLE" --condition=None --format=none
done
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" --role=roles/iam.workloadIdentityUser --format=none \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/github/attribute.repository_id/$REPO_ID"
echo "Done. GitHub can now deploy $PROJECT."
