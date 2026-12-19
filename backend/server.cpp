#include "httplib.h"
#include <iostream>
#include <fstream>
#include <sstream>
#include <string>
#include <algorithm>
#include <cctype>

using namespace std;

const int MAX_RECORDS = 100;
const string DATA_DIR = "../data/";

struct Donor {
    string id, name, bloodGroup, contact, city;
    int age;
    bool available;
};
struct BloodRequest {
    string patient, bloodGroup, hospital, city, contact;
};

Donor donors[MAX_RECORDS];
BloodRequest requests[MAX_RECORDS];
int totalDonors = 0;
int totalRequests = 0;

string cleanField(string value) {
    for (char &ch : value) {
        if (ch == '|' || ch == '\n' || ch == '\r') ch = ' ';
    }
    return value;
}
string lowerText(string value) {
    transform(value.begin(), value.end(), value.begin(),
              [](unsigned char c) { return static_cast<char>(tolower(c)); });
    return value;
}
string upperText(string value) {
    transform(value.begin(), value.end(), value.begin(),
              [](unsigned char c) { return static_cast<char>(toupper(c)); });
    return value;
}
bool validBloodGroup(string group) {
    group = upperText(group);
    return group == "A+" || group == "A-" || group == "B+" || group == "B-" ||
           group == "AB+" || group == "AB-" || group == "O+" || group == "O-";
}
string jsonEscape(const string &value) {
    string out;
    for (char ch : value) {
        if (ch == '"' || ch == '\\') out += '\\';
        if (ch == '\n') out += "\\n";
        else if (ch != '\r') out += ch;
    }
    return out;
}
string getValue(const httplib::Request &req, const string &key) {
    if (req.has_param(key)) return req.get_param_value(key);
    return "";
}
void loadDonors() {
    ifstream file(DATA_DIR + "donors.txt");
    string line;
    totalDonors = 0;
    while (getline(file, line) && totalDonors < MAX_RECORDS) {
        stringstream ss(line);
        string age, available;
        Donor d;
        if (!getline(ss,d.id,'|') || !getline(ss,d.name,'|') ||
            !getline(ss,age,'|') || !getline(ss,d.bloodGroup,'|') ||
            !getline(ss,d.contact,'|') || !getline(ss,d.city,'|') ||
            !getline(ss,available,'|')) continue;
        try { d.age = stoi(age); } catch (...) { continue; }
        d.available = (available == "1");
        donors[totalDonors++] = d;
    }
}
void saveDonors() {
    ofstream file(DATA_DIR + "donors.txt");
    for (int i = 0; i < totalDonors; i++) {
        file << donors[i].id << "|" << donors[i].name << "|" << donors[i].age << "|"
             << donors[i].bloodGroup << "|" << donors[i].contact << "|" << donors[i].city
             << "|" << (donors[i].available ? 1 : 0) << "\n";
    }
}
void loadRequests() {
    ifstream file(DATA_DIR + "requests.txt");
    string line;
    totalRequests = 0;
    while (getline(file, line) && totalRequests < MAX_RECORDS) {
        stringstream ss(line);
        BloodRequest r;
        if (getline(ss,r.patient,'|') && getline(ss,r.bloodGroup,'|') &&
            getline(ss,r.hospital,'|') && getline(ss,r.city,'|') &&
            getline(ss,r.contact,'|')) requests[totalRequests++] = r;
    }
}
void saveRequests() {
    ofstream file(DATA_DIR + "requests.txt");
    for (int i = 0; i < totalRequests; i++)
        file << requests[i].patient << "|" << requests[i].bloodGroup << "|"
             << requests[i].hospital << "|" << requests[i].city << "|"
             << requests[i].contact << "\n";
}
bool donorIdExists(const string &id) {
    for (int i = 0; i < totalDonors; i++)
        if (lowerText(donors[i].id) == lowerText(id)) return true;
    return false;
}
string donorJson(const Donor &d, bool privateDetails) {
    string json = "{\"id\":\"" + jsonEscape(d.id) + "\",\"name\":\"" + jsonEscape(d.name) +
        "\",\"age\":" + to_string(d.age) + ",\"bloodGroup\":\"" + jsonEscape(d.bloodGroup) +
        "\",\"city\":\"" + jsonEscape(d.city) + "\",\"available\":" + (d.available ? "true" : "false");
    if (privateDetails) json += ",\"contact\":\"" + jsonEscape(d.contact) + "\"";
    return json + "}";
}
string requestJson(const BloodRequest &r) {
    return "{\"patient\":\"" + jsonEscape(r.patient) + "\",\"bloodGroup\":\"" +
        jsonEscape(r.bloodGroup) + "\",\"hospital\":\"" + jsonEscape(r.hospital) +
        "\",\"city\":\"" + jsonEscape(r.city) + "\",\"contact\":\"" + jsonEscape(r.contact) + "\"}";
}
void setCors(httplib::Response &res) {
    res.set_header("Access-Control-Allow-Origin", "*");
    res.set_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.set_header("Access-Control-Allow-Headers", "Content-Type");
}
void jsonResponse(httplib::Response &res, const string &body, int status = 200) {
    res.status = status;
    res.set_content(body, "application/json");
}
int main() {
    loadDonors();
    loadRequests();

    httplib::Server server;
    server.set_pre_routing_handler([](const httplib::Request &, httplib::Response &res) {
        setCors(res);
        return httplib::Server::HandlerResponse::Unhandled;
    });
    server.Options(R"(.*)", [](const httplib::Request &, httplib::Response &res) {
        setCors(res);
        res.status = 204;
    });
    server.Get("/api/health", [](const httplib::Request &, httplib::Response &res) {
        jsonResponse(res, "{\"status\":\"BloodConnect C++ server is running\"}");
    });


    server.Post("/api/donors", [](const httplib::Request &req, httplib::Response &res) {
        string id = cleanField(getValue(req,"id"));
        string name = cleanField(getValue(req,"name"));
        string group = upperText(getValue(req,"bloodGroup"));
        string contact = cleanField(getValue(req,"contact"));
        string city = cleanField(getValue(req,"city"));
        string ageText = getValue(req,"age");
        int age = 0;
        try { age = stoi(ageText); } catch (...) { jsonResponse(res,"{\"error\":\"Enter a valid age.\"}",400); return; }
        if (id.empty() || name.empty() || contact.empty() || city.empty() ||
            age < 18 || age > 65 || !validBloodGroup(group)) {
            jsonResponse(res,"{\"error\":\"Please enter valid details. Age must be 18–65 and blood group must be valid.\"}",400); return;
        }
        if (totalDonors >= MAX_RECORDS) { jsonResponse(res,"{\"error\":\"Donor storage is full (100 records).\"}",400); return; }
        if (donorIdExists(id)) { jsonResponse(res,"{\"error\":\"This donor ID already exists. Use another ID.\"}",400); return; }
        Donor d = {id,name,group,contact,city,age,getValue(req,"available") == "1"};
        donors[totalDonors++] = d;
        saveDonors();
        jsonResponse(res,"{\"message\":\"Donor registered successfully.\"}",201);
    });

    server.Get("/api/donors", [](const httplib::Request &req, httplib::Response &res) {
        string group = upperText(getValue(req,"group"));
        string city = lowerText(getValue(req,"city"));
        string body = "{\"donors\":[";
        bool first = true;
        for (int i = 0; i < totalDonors; i++) {
            bool groupMatch = group.empty() || upperText(donors[i].bloodGroup) == group;
            bool cityMatch = city.empty() || lowerText(donors[i].city).find(city) != string::npos;
            if (donors[i].available && groupMatch && cityMatch) {
                if (!first) body += ",";
                body += donorJson(donors[i], false);
                first = false;
            }
        }
        jsonResponse(res,body + "]}");
    });

    server.Post("/api/requests", [](const httplib::Request &req, httplib::Response &res) {
        BloodRequest r;
        r.patient = cleanField(getValue(req,"patient"));
        r.bloodGroup = upperText(getValue(req,"bloodGroup"));
        r.hospital = cleanField(getValue(req,"hospital"));
        r.city = cleanField(getValue(req,"city"));
        r.contact = cleanField(getValue(req,"contact"));
        if (r.patient.empty() || r.hospital.empty() || r.city.empty() || r.contact.empty() || !validBloodGroup(r.bloodGroup)) {
            jsonResponse(res,"{\"error\":\"Please complete all fields and select a valid blood group.\"}",400); return;
        }
        if (totalRequests >= MAX_RECORDS) { jsonResponse(res,"{\"error\":\"Request storage is full (100 records).\"}",400); return; }
        requests[totalRequests++] = r;
        saveRequests();
        jsonResponse(res,"{\"message\":\"Blood request submitted successfully.\"}",201);
    });

    // Local demonstration endpoints. Do not expose this unauthenticated server to the internet.
    server.Get("/api/admin/donors", [](const httplib::Request &, httplib::Response &res) {
        string body = "{\"donors\":[";
        for (int i = 0; i < totalDonors; i++) {
            if (i) body += ",";
            body += donorJson(donors[i], true);
        }
        jsonResponse(res,body + "]}");
    });
    server.Get("/api/admin/requests", [](const httplib::Request &, httplib::Response &res) {
        string body = "{\"requests\":[";
        for (int i = 0; i < totalRequests; i++) {
            if (i) body += ",";
            body += requestJson(requests[i]);
        }
        jsonResponse(res,body + "]}");
    });

    cout << "=====================================\n";
    cout << "       BLOODCONNECT C++ SERVER\n";
    cout << "=====================================\n";
    cout << "Server running at http://localhost:8080\n";
    cout << "Keep this terminal open while using the website.\n";
    cout << "Press Ctrl+C to stop.\n";
    if (!server.listen("localhost", 8080)) {
        cerr << "Could not start server. Port 8080 may already be in use.\n";
        return 1;
    }
    return 0;
}
